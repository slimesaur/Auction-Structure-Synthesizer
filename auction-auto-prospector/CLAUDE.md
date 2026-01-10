# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CLI service that extracts predetermined information from Brazilian auction notice PDFs using AWS Bedrock (Claude 3.7 Sonnet) and outputs to CSV.

## Commands

```bash
npm start                        # Run extraction (reads ./notices, outputs to ./output)
npm start -i <dir> -o <dir>      # Custom input/output directories
npm test                         # Run all tests
npm test:watch                   # Run tests in watch mode
npm run build                    # Compile TypeScript to dist/
```

## Architecture

The service follows a pipeline pattern:

```
PDF Files → pdf-reader.ts → extractor.ts → validator.ts → csv-writer.ts → CSV Output
                                ↓
                         prompt.ts (GenAI prompt)
```

**Key modules:**
- `src/types.ts` - Zod schemas for runtime validation of GenAI responses. All extracted fields are defined here with `AuctionDataSchema`
- `src/extractor.ts` - AWS Bedrock integration using Converse API. Includes retry logic (max 2 retries) for API/validation failures
- `src/validator.ts` - Parses GenAI JSON responses and validates against Zod schema. Handles markdown code block cleanup
- `src/prompt.ts` - Portuguese extraction prompt template. Modify `EXTRACTION_PROMPT` to change extraction behavior

## AWS Configuration

- Region: `us-east-1`
- Model: `us.anthropic.claude-3-7-sonnet-20250219-v1:0` (inference profile)
- Requires AWS credentials configured via `aws configure`

## Field Definitions

Extraction fields are defined in `fields.md`. To add/modify fields:
1. Update `fields.md` with new field definitions
2. Update `AuctionDataSchema` in `src/types.ts`
3. Update the prompt in `src/prompt.ts`
4. Update CSV headers in `src/csv-writer.ts`

## Language

All auction notices and extracted data are in Brazilian Portuguese.
