# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Service that extracts predetermined information from Brazilian auction notice PDFs using AWS Bedrock (Claude 3.7 Sonnet) and outputs to CSV. Available as both CLI and web application.

## CLI Commands

```bash
npm start                        # Run extraction (reads ./notices, outputs to ./output)
npm start -i <dir> -o <dir>      # Custom input/output directories
npm test                         # Run all tests
npm test:watch                   # Run tests in watch mode
npm run build                    # Compile TypeScript to dist/
```

## Web Pipeline Deployment

```bash
# Prerequisites
aws configure                    # Configure AWS credentials
npm install -g aws-cdk           # Install CDK CLI

# Deploy everything (one command)
./deploy.sh

# Individual deployments
cd infrastructure && npm run deploy  # Deploy CDK stack only
cd frontend && npm run build         # Build frontend only
```

## Architecture

### CLI Mode
```
PDF Files -> pdf-reader.ts -> extractor.ts -> validator.ts -> csv-writer.ts -> CSV Output
                                |
                         prompt.ts (GenAI prompt)
```

### Web Mode
```
React Frontend -> API Gateway -> Lambda (orchestrator)
                                    |
                              Step Functions
                                    |
                    +---------------+---------------+
                    |               |               |
              PDF Processor   PDF Processor   PDF Processor
              (Lambda)        (Lambda)        (Lambda)
                    |               |               |
              AWS Bedrock     AWS Bedrock     AWS Bedrock
                    +---------------+---------------+
                                    |
                            CSV Generator (Lambda)
                                    |
                            S3 (presigned URL)
                                    |
                            Frontend downloads CSV
```

## Project Structure

```
auction-auto-prospector/
├── src/                    # CLI code
├── infrastructure/         # AWS CDK stacks
│   ├── lib/
│   │   └── auction-extractor-stack.ts
│   └── bin/app.ts
├── lambda/                 # Lambda functions
│   ├── shared/            # Shared types, validator, prompt
│   ├── pdf-processor/     # Extract data from single PDF
│   ├── csv-generator/     # Generate CSV from results
│   └── job-orchestrator/  # API handler
├── frontend/              # React web app
│   └── src/
└── deploy.sh              # One-click deployment
```

## Key Modules

**CLI:**
- `src/types.ts` - Zod schemas for runtime validation
- `src/extractor.ts` - AWS Bedrock integration
- `src/validator.ts` - JSON parsing and validation
- `src/prompt.ts` - Portuguese extraction prompt

**Lambda (reused from CLI):**
- `lambda/shared/types.ts` - Same Zod schemas
- `lambda/shared/validator.ts` - Same validation
- `lambda/shared/prompt.ts` - Same extraction prompt
- `lambda/pdf-processor/index.ts` - Adapted extractor for Lambda

**Infrastructure:**
- `infrastructure/lib/auction-extractor-stack.ts` - CDK stack with all resources

## AWS Services Used

- **S3** - PDF uploads, CSV storage, frontend hosting
- **Lambda** - PDF processing, CSV generation, orchestration
- **Step Functions** - Workflow orchestration (parallel processing)
- **API Gateway** - REST API with API key auth
- **CloudFront** - Frontend CDN
- **Bedrock** - Claude 3.7 Sonnet for extraction

## AWS Configuration

- Region: `us-east-1`
- Model: `us.anthropic.claude-3-7-sonnet-20250219-v1:0`
- Requires AWS credentials via `aws configure`

## API Endpoints

- `POST /jobs` - Create job, get presigned upload URLs
- `POST /jobs/{jobId}/start` - Start processing
- `GET /jobs/{jobId}/status` - Poll for job status
- `GET /jobs/{jobId}/download` - Get CSV download URL

## Field Definitions

Extraction fields are defined in `fields.md`. To add/modify fields:
1. Update `fields.md` with new field definitions
2. Update `AuctionDataSchema` in `src/types.ts` AND `lambda/shared/types.ts`
3. Update the prompt in `src/prompt.ts` AND `lambda/shared/prompt.ts`
4. Update CSV headers in `src/csv-writer.ts` AND `lambda/csv-generator/index.ts`

## Language

All auction notices and extracted data are in Brazilian Portuguese.
