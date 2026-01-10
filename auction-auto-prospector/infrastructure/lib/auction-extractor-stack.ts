import * as cdk from "aws-cdk-lib";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as lambdaNodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as sfn from "aws-cdk-lib/aws-stepfunctions";
import * as tasks from "aws-cdk-lib/aws-stepfunctions-tasks";
import * as iam from "aws-cdk-lib/aws-iam";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as cloudfrontOrigins from "aws-cdk-lib/aws-cloudfront-origins";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";
import * as path from "path";

export class AuctionExtractorStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ========================================
    // S3 BUCKETS
    // ========================================

    // Storage bucket for PDFs and CSVs
    const storageBucket = new s3.Bucket(this, "StorageBucket", {
      bucketName: `auction-extractor-storage-${this.account}-${this.region}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [
        {
          allowedHeaders: ["*"],
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST],
          allowedOrigins: ["*"],
          exposedHeaders: ["ETag"],
          maxAge: 3000,
        },
      ],
      lifecycleRules: [
        {
          id: "DeleteOldJobs",
          prefix: "jobs/",
          expiration: cdk.Duration.days(7),
        },
      ],
    });

    // Frontend hosting bucket
    const frontendBucket = new s3.Bucket(this, "FrontendBucket", {
      bucketName: `auction-extractor-frontend-${this.account}-${this.region}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
    });

    // ========================================
    // LAMBDA FUNCTIONS
    // ========================================

    const lambdaDir = path.join(__dirname, "../../lambda");

    // PDF Processor Lambda
    const pdfProcessorFn = new lambdaNodejs.NodejsFunction(this, "PdfProcessorFn", {
      entry: path.join(lambdaDir, "pdf-processor/index.ts"),
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_18_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.minutes(5),
      memorySize: 1024,
      environment: {
        BUCKET_NAME: storageBucket.bucketName,
      },
      bundling: {
        minify: false,
        sourceMap: true,
        externalModules: ["@aws-sdk/*", "pdfjs-dist"],
        format: lambdaNodejs.OutputFormat.ESM,
        commandHooks: {
          beforeBundling: () => [],
          beforeInstall: () => [],
          afterBundling: (_inputDir: string, outputDir: string) => [
            `cd ${outputDir}`,
            `npm init -y`,
            `npm install pdfjs-dist@4.0.379 --save`,
          ],
        },
      },
    });

    // CSV Generator Lambda
    const csvGeneratorFn = new lambdaNodejs.NodejsFunction(this, "CsvGeneratorFn", {
      entry: path.join(lambdaDir, "csv-generator/index.ts"),
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_18_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.minutes(1),
      memorySize: 512,
      environment: {
        BUCKET_NAME: storageBucket.bucketName,
      },
      bundling: {
        minify: true,
        sourceMap: true,
        externalModules: ["@aws-sdk/*"],
      },
    });

    // Job Orchestrator Lambda
    const jobOrchestratorFn = new lambdaNodejs.NodejsFunction(this, "JobOrchestratorFn", {
      entry: path.join(lambdaDir, "job-orchestrator/index.ts"),
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_18_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      environment: {
        BUCKET_NAME: storageBucket.bucketName,
      },
      bundling: {
        minify: true,
        sourceMap: true,
        externalModules: ["@aws-sdk/*"],
      },
    });

    // ========================================
    // DYNAMODB TABLE FOR PROMPT VERSIONS
    // ========================================

    const promptVersionsTable = new dynamodb.Table(this, "PromptVersionsTable", {
      tableName: `prompt-versions-${this.account}-${this.region}`,
      partitionKey: { name: "PK", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "SK", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.RETAIN, // Keep versions on stack deletion
    });

    // ========================================
    // PROMPT MANAGER LAMBDA
    // ========================================

    const promptManagerFn = new lambdaNodejs.NodejsFunction(this, "PromptManagerFn", {
      entry: path.join(lambdaDir, "prompt-manager/index.ts"),
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_18_X,
      architecture: lambda.Architecture.ARM_64,
      timeout: cdk.Duration.minutes(2),
      memorySize: 512,
      environment: {
        PROMPT_TABLE_NAME: promptVersionsTable.tableName,
        BEDROCK_MODEL_ID: "us.anthropic.claude-3-7-sonnet-20250219-v1:0",
      },
      bundling: {
        minify: true,
        sourceMap: true,
        externalModules: ["@aws-sdk/*"],
      },
    });

    // ========================================
    // IAM PERMISSIONS
    // ========================================

    // PDF Processor permissions
    storageBucket.grantRead(pdfProcessorFn);
    pdfProcessorFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        resources: ["*"],
      })
    );

    // CSV Generator permissions
    storageBucket.grantReadWrite(csvGeneratorFn);

    // Job Orchestrator permissions
    storageBucket.grantReadWrite(jobOrchestratorFn);

    // Prompt Manager permissions
    promptVersionsTable.grantReadWriteData(promptManagerFn);
    promptManagerFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        resources: ["*"],
      })
    );

    // ========================================
    // STEP FUNCTIONS
    // ========================================

    // Task: Process single PDF
    const processPdfTask = new tasks.LambdaInvoke(this, "ProcessPdfTask", {
      lambdaFunction: pdfProcessorFn,
      outputPath: "$.Payload",
      retryOnServiceExceptions: true,
    });

    processPdfTask.addRetry({
      maxAttempts: 2,
      interval: cdk.Duration.seconds(5),
      backoffRate: 2,
    });

    // Task: Generate CSV
    const generateCsvTask = new tasks.LambdaInvoke(this, "GenerateCsvTask", {
      lambdaFunction: csvGeneratorFn,
      outputPath: "$.Payload",
    });

    // Map state for parallel PDF processing
    const mapState = new sfn.Map(this, "ProcessAllPdfs", {
      maxConcurrency: 5,
      itemsPath: "$.files",
      parameters: {
        "jobId.$": "$.jobId",
        "bucket.$": "$.bucket",
        "key.$": "$$.Map.Item.Value.key",
        "filename.$": "$$.Map.Item.Value.filename",
      },
      resultPath: "$.processingResults",
    });

    mapState.itemProcessor(processPdfTask);

    // Prepare input for CSV generator
    const prepareCsvInput = new sfn.Pass(this, "PrepareCsvInput", {
      parameters: {
        "jobId.$": "$.jobId",
        "bucket.$": "$.bucket",
        "results.$": "$.processingResults",
      },
    });

    // Build the state machine (simplified - no email step)
    const definition = mapState
      .next(prepareCsvInput)
      .next(generateCsvTask);

    const stateMachine = new sfn.StateMachine(this, "AuctionProcessingStateMachine", {
      stateMachineName: "AuctionPdfProcessing",
      definitionBody: sfn.DefinitionBody.fromChainable(definition),
      timeout: cdk.Duration.hours(1),
      tracingEnabled: true,
    });

    // Grant job orchestrator permission to start and describe state machine
    stateMachine.grantStartExecution(jobOrchestratorFn);
    stateMachine.grantRead(jobOrchestratorFn);

    // Add state machine ARN to job orchestrator environment
    jobOrchestratorFn.addEnvironment("STATE_MACHINE_ARN", stateMachine.stateMachineArn);

    // ========================================
    // API GATEWAY
    // ========================================

    const api = new apigateway.RestApi(this, "AuctionExtractorApi", {
      restApiName: "Auction Extractor API",
      description: "API for auction PDF extraction service",
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ["Content-Type", "X-Api-Key"],
      },
    });

    // API Key for authentication
    const apiKey = api.addApiKey("AuctionExtractorApiKey", {
      apiKeyName: "auction-extractor-key",
      description: "API key for auction extractor",
    });

    const usagePlan = api.addUsagePlan("AuctionExtractorUsagePlan", {
      name: "Standard",
      description: "Standard usage plan",
      throttle: {
        rateLimit: 10,
        burstLimit: 20,
      },
      quota: {
        limit: 1000,
        period: apigateway.Period.MONTH,
      },
    });

    usagePlan.addApiKey(apiKey);
    usagePlan.addApiStage({ stage: api.deploymentStage });

    // Lambda integration
    const jobOrchestratorIntegration = new apigateway.LambdaIntegration(jobOrchestratorFn);

    // POST /jobs - Create job
    const jobsResource = api.root.addResource("jobs");
    jobsResource.addMethod("POST", jobOrchestratorIntegration, {
      apiKeyRequired: true,
    });

    // Resources under /jobs/{jobId}
    const jobIdResource = jobsResource.addResource("{jobId}");

    // POST /jobs/{jobId}/start - Start processing
    const startResource = jobIdResource.addResource("start");
    startResource.addMethod("POST", jobOrchestratorIntegration, {
      apiKeyRequired: true,
    });

    // GET /jobs/{jobId}/status - Get job status
    const statusResource = jobIdResource.addResource("status");
    statusResource.addMethod("GET", jobOrchestratorIntegration, {
      apiKeyRequired: true,
    });

    // GET /jobs/{jobId}/download - Get download URL
    const downloadResource = jobIdResource.addResource("download");
    downloadResource.addMethod("GET", jobOrchestratorIntegration, {
      apiKeyRequired: true,
    });

    // ========================================
    // PROMPT MANAGER API ROUTES
    // ========================================

    const promptManagerIntegration = new apigateway.LambdaIntegration(promptManagerFn);

    // /prompts resource
    const promptsResource = api.root.addResource("prompts");

    // GET /prompts/current - Get active prompt
    const currentPromptResource = promptsResource.addResource("current");
    currentPromptResource.addMethod("GET", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // POST /prompts/suggest - Generate AI suggestions
    const suggestResource = promptsResource.addResource("suggest");
    suggestResource.addMethod("POST", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // /prompts/versions resource
    const versionsResource = promptsResource.addResource("versions");

    // GET /prompts/versions - List all versions
    versionsResource.addMethod("GET", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // POST /prompts/versions - Save new version
    versionsResource.addMethod("POST", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // /prompts/versions/{id} resource
    const versionIdResource = versionsResource.addResource("{id}");

    // GET /prompts/versions/{id} - Get specific version
    versionIdResource.addMethod("GET", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // GET /prompts/versions/{id}/diff - Get diff vs current
    const diffResource = versionIdResource.addResource("diff");
    diffResource.addMethod("GET", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // /prompts/rollback/{id} resource
    const rollbackResource = promptsResource.addResource("rollback");
    const rollbackIdResource = rollbackResource.addResource("{id}");

    // POST /prompts/rollback/{id} - Rollback to version
    rollbackIdResource.addMethod("POST", promptManagerIntegration, {
      apiKeyRequired: true,
    });

    // ========================================
    // CLOUDFRONT FOR FRONTEND
    // ========================================

    const originAccessIdentity = new cloudfront.OriginAccessIdentity(this, "OAI", {
      comment: "OAI for Auction Extractor frontend",
    });

    frontendBucket.grantRead(originAccessIdentity);

    const distribution = new cloudfront.Distribution(this, "FrontendDistribution", {
      defaultBehavior: {
        origin: new cloudfrontOrigins.S3Origin(frontendBucket, {
          originAccessIdentity,
        }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      defaultRootObject: "index.html",
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
          ttl: cdk.Duration.minutes(5),
        },
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
          ttl: cdk.Duration.minutes(5),
        },
      ],
    });

    // ========================================
    // OUTPUTS
    // ========================================

    new cdk.CfnOutput(this, "ApiEndpoint", {
      value: api.url,
      description: "API Gateway endpoint URL",
    });

    new cdk.CfnOutput(this, "ApiKeyId", {
      value: apiKey.keyId,
      description: "API Key ID (use AWS CLI to get the actual key value)",
    });

    new cdk.CfnOutput(this, "FrontendUrl", {
      value: `https://${distribution.distributionDomainName}`,
      description: "CloudFront distribution URL for frontend",
    });

    new cdk.CfnOutput(this, "FrontendBucketName", {
      value: frontendBucket.bucketName,
      description: "S3 bucket for frontend deployment",
    });

    new cdk.CfnOutput(this, "StorageBucketName", {
      value: storageBucket.bucketName,
      description: "S3 bucket for PDF and CSV storage",
    });

    new cdk.CfnOutput(this, "StateMachineArn", {
      value: stateMachine.stateMachineArn,
      description: "Step Functions state machine ARN",
    });
  }
}
