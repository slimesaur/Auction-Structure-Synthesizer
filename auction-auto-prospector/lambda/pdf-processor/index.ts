import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
} from "@aws-sdk/client-bedrock-runtime";
import type { PDFProcessorInput, PDFProcessorOutput, AuctionData } from "../shared/types";
import { parseAndValidate } from "../shared/validator";
import { buildPrompt } from "../shared/prompt";

// Use pdfjs-dist legacy build for Node.js (no DOM dependencies)
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const MODEL_ID = "us.anthropic.claude-3-7-sonnet-20250219-v1:0";
const MAX_RETRIES = 2;

const s3Client = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });
const bedrockClient = new BedrockRuntimeClient({ region: "us-east-1" });

async function getPdfTextFromS3(bucket: string, key: string): Promise<string> {
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  const response = await s3Client.send(command);

  if (!response.Body) {
    throw new Error("Empty response body from S3");
  }

  const bytes = await response.Body.transformToByteArray();
  const uint8Array = new Uint8Array(bytes);

  // Use pdfjs-dist to extract text
  const pdf = await getDocument({ data: uint8Array }).promise;

  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(" ");
    fullText += pageText + "\n";
  }

  return fullText;
}

async function invokeModel(prompt: string): Promise<string> {
  const messages: Message[] = [
    {
      role: "user",
      content: [{ text: prompt }],
    },
  ];

  const command = new ConverseCommand({
    modelId: MODEL_ID,
    messages,
    inferenceConfig: {
      maxTokens: 2048,
    },
  });

  const response = await bedrockClient.send(command);

  const textContent = response.output?.message?.content?.find(
    (c) => c.text !== undefined
  );

  if (!textContent?.text) {
    throw new Error("No text content in response");
  }

  return textContent.text;
}

async function extractAuctionData(
  pdfText: string
): Promise<{ data: AuctionData | null; error?: string }> {
  const prompt = buildPrompt(pdfText);

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await invokeModel(prompt);
      const validation = parseAndValidate(response);

      if (validation.success && validation.data) {
        return { data: validation.data };
      }

      if (attempt < MAX_RETRIES) {
        console.log(
          `Validation failed (attempt ${attempt + 1}/${MAX_RETRIES + 1}): ${validation.error}`
        );
        continue;
      }

      return {
        data: null,
        error: validation.error || "Validation failed after retries",
      };
    } catch (error) {
      if (attempt < MAX_RETRIES) {
        console.log(
          `API error (attempt ${attempt + 1}/${MAX_RETRIES + 1}): ${error instanceof Error ? error.message : "Unknown error"}`
        );
        continue;
      }

      return {
        data: null,
        error: `API error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  return { data: null, error: "Extraction failed after all retries" };
}

export const handler = async (event: PDFProcessorInput): Promise<PDFProcessorOutput> => {
  console.log("Processing PDF:", event.filename);

  try {
    // Get PDF text from S3
    const pdfText = await getPdfTextFromS3(event.bucket, event.key);
    console.log(`Extracted ${pdfText.length} characters from PDF`);

    // Extract auction data using Bedrock
    const result = await extractAuctionData(pdfText);

    return {
      filename: event.filename,
      data: result.data,
      error: result.error,
    };
  } catch (error) {
    console.error("Error processing PDF:", error);
    return {
      filename: event.filename,
      data: null,
      error: `Processing error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
};
