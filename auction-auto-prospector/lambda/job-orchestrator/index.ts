import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { SFNClient, StartExecutionCommand, DescribeExecutionCommand } from "@aws-sdk/client-sfn";
import { randomUUID } from "crypto";
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import type { JobMetadata } from "../shared/types";

const s3Client = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
const sfnClient = new SFNClient({ region: process.env.AWS_REGION || "us-east-1" });

const BUCKET_NAME = process.env.BUCKET_NAME || "";
const STATE_MACHINE_ARN = process.env.STATE_MACHINE_ARN || "";

interface CreateJobRequest {
  fileNames: string[];
}

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Api-Key",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  };
}

function jsonResponse(statusCode: number, body: object): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(),
    },
    body: JSON.stringify(body),
  };
}

async function handleCreateJob(body: CreateJobRequest): Promise<APIGatewayProxyResult> {
  const jobId = randomUUID();
  const { fileNames } = body;

  if (!fileNames || !Array.isArray(fileNames) || fileNames.length === 0) {
    return jsonResponse(400, { error: "fileNames array is required" });
  }

  if (fileNames.length > 20) {
    return jsonResponse(400, { error: "Maximum 20 files per job" });
  }

  // Generate presigned URLs for each file
  const uploadUrls: Record<string, string> = {};

  for (const fileName of fileNames) {
    const key = `jobs/${jobId}/uploads/${fileName}`;
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: "application/pdf",
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 }); // 1 hour
    uploadUrls[fileName] = url;
  }

  // Create job metadata
  const metadata: JobMetadata = {
    jobId,
    email: "",
    files: fileNames,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  // Save job metadata to S3
  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: `jobs/${jobId}/metadata.json`,
      Body: JSON.stringify(metadata),
      ContentType: "application/json",
    })
  );

  return jsonResponse(200, {
    jobId,
    uploadUrls,
  });
}

async function handleStartJob(jobId: string): Promise<APIGatewayProxyResult> {
  // Build Step Functions input
  const sfnInput = {
    jobId,
    bucket: BUCKET_NAME,
    files: [] as Array<{ bucket: string; key: string; filename: string }>,
  };

  // Get the file list from metadata
  try {
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: `jobs/${jobId}/metadata.json`,
      })
    );

    if (!response.Body) {
      return jsonResponse(404, { error: "Job not found" });
    }

    const metadataStr = await response.Body.transformToString();
    const metadata: JobMetadata = JSON.parse(metadataStr);

    // Build files array for Step Functions
    sfnInput.files = metadata.files.map((filename) => ({
      bucket: BUCKET_NAME,
      key: `jobs/${jobId}/uploads/${filename}`,
      filename,
    }));

    // Update metadata with status
    metadata.status = "processing";

    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: `jobs/${jobId}/metadata.json`,
        Body: JSON.stringify(metadata),
        ContentType: "application/json",
      })
    );
  } catch (error) {
    console.error("Error reading job metadata:", error);
    return jsonResponse(404, { error: "Job not found" });
  }

  // Start Step Functions execution
  let executionArn: string;
  try {
    const startCommand = new StartExecutionCommand({
      stateMachineArn: STATE_MACHINE_ARN,
      name: `job-${jobId}-${Date.now()}`,
      input: JSON.stringify(sfnInput),
    });

    const result = await sfnClient.send(startCommand);
    executionArn = result.executionArn || "";

    // Save execution ARN to metadata
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: `jobs/${jobId}/metadata.json`,
      })
    );
    const metadataStr = await response.Body?.transformToString();
    if (metadataStr) {
      const metadata = JSON.parse(metadataStr);
      metadata.executionArn = executionArn;
      await s3Client.send(
        new PutObjectCommand({
          Bucket: BUCKET_NAME,
          Key: `jobs/${jobId}/metadata.json`,
          Body: JSON.stringify(metadata),
          ContentType: "application/json",
        })
      );
    }
  } catch (error) {
    console.error("Error starting Step Functions:", error);
    return jsonResponse(500, { error: "Failed to start processing" });
  }

  return jsonResponse(200, {
    message: "Processing started",
    jobId,
    executionArn,
  });
}

async function handleGetStatus(jobId: string): Promise<APIGatewayProxyResult> {
  try {
    // Get job metadata
    const response = await s3Client.send(
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: `jobs/${jobId}/metadata.json`,
      })
    );

    if (!response.Body) {
      return jsonResponse(404, { error: "Job not found" });
    }

    const metadataStr = await response.Body.transformToString();
    const metadata = JSON.parse(metadataStr);

    // If we have an execution ARN, check its status
    if (metadata.executionArn) {
      try {
        const describeCommand = new DescribeExecutionCommand({
          executionArn: metadata.executionArn,
        });
        const executionResult = await sfnClient.send(describeCommand);

        let status: string;
        switch (executionResult.status) {
          case "RUNNING":
            status = "processing";
            break;
          case "SUCCEEDED":
            status = "completed";
            break;
          case "FAILED":
          case "TIMED_OUT":
          case "ABORTED":
            status = "failed";
            break;
          default:
            status = metadata.status;
        }

        return jsonResponse(200, {
          jobId,
          status,
          files: metadata.files,
          createdAt: metadata.createdAt,
        });
      } catch (sfnError) {
        console.error("Error checking execution status:", sfnError);
      }
    }

    return jsonResponse(200, {
      jobId,
      status: metadata.status,
      files: metadata.files,
      createdAt: metadata.createdAt,
    });
  } catch (error) {
    console.error("Error getting job status:", error);
    return jsonResponse(404, { error: "Job not found" });
  }
}

async function handleGetDownload(jobId: string): Promise<APIGatewayProxyResult> {
  try {
    // Check if CSV exists
    const csvKey = `jobs/${jobId}/results.csv`;

    try {
      await s3Client.send(
        new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: csvKey,
        })
      );
    } catch {
      return jsonResponse(404, { error: "Results not ready yet" });
    }

    // Generate presigned URL for download
    const downloadUrl = await getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: csvKey,
      }),
      { expiresIn: 3600 } // 1 hour
    );

    return jsonResponse(200, {
      jobId,
      downloadUrl,
    });
  } catch (error) {
    console.error("Error getting download URL:", error);
    return jsonResponse(500, { error: "Failed to generate download URL" });
  }
}

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  console.log("Event:", JSON.stringify(event, null, 2));

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: "",
    };
  }

  const path = event.path;
  const method = event.httpMethod;

  try {
    // POST /jobs - Create a new job
    if (method === "POST" && path === "/jobs") {
      const body: CreateJobRequest = JSON.parse(event.body || "{}");
      return await handleCreateJob(body);
    }

    // POST /jobs/{jobId}/start - Start processing
    if (method === "POST" && path.match(/^\/jobs\/[^/]+\/start$/)) {
      const jobId = event.pathParameters?.jobId;
      if (!jobId) {
        return jsonResponse(400, { error: "Job ID is required" });
      }
      return await handleStartJob(jobId);
    }

    // GET /jobs/{jobId}/status - Get job status
    if (method === "GET" && path.match(/^\/jobs\/[^/]+\/status$/)) {
      const jobId = event.pathParameters?.jobId;
      if (!jobId) {
        return jsonResponse(400, { error: "Job ID is required" });
      }
      return await handleGetStatus(jobId);
    }

    // GET /jobs/{jobId}/download - Get download URL
    if (method === "GET" && path.match(/^\/jobs\/[^/]+\/download$/)) {
      const jobId = event.pathParameters?.jobId;
      if (!jobId) {
        return jsonResponse(400, { error: "Job ID is required" });
      }
      return await handleGetDownload(jobId);
    }

    return jsonResponse(404, { error: "Not found" });
  } catch (error) {
    console.error("Error:", error);
    return jsonResponse(500, {
      error: error instanceof Error ? error.message : "Internal server error",
    });
  }
};
