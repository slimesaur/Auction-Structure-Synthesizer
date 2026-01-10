import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
} from "@aws-sdk/client-bedrock-runtime";
import { buildPrompt } from "./prompt.js";
import { parseAndValidate, type ValidationResult } from "./validator.js";
import type { AuctionData } from "./types.js";

const MODEL_ID = "us.anthropic.claude-3-7-sonnet-20250219-v1:0";
const MAX_RETRIES = 2;

let client: BedrockRuntimeClient | null = null;

function getClient(): BedrockRuntimeClient {
  if (!client) {
    client = new BedrockRuntimeClient({ region: "us-east-1" });
  }
  return client;
}

async function invokeModel(prompt: string): Promise<string> {
  const bedrockClient = getClient();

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

export async function extractAuctionData(
  pdfText: string
): Promise<{ data: AuctionData | null; error?: string }> {
  const prompt = buildPrompt(pdfText);

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await invokeModel(prompt);
      const validation: ValidationResult = parseAndValidate(response);

      if (validation.success && validation.data) {
        return { data: validation.data };
      }

      // If validation failed and we have retries left, try again
      if (attempt < MAX_RETRIES) {
        console.log(
          `  Validation failed (attempt ${attempt + 1}/${MAX_RETRIES + 1}): ${validation.error}`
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
          `  API error (attempt ${attempt + 1}/${MAX_RETRIES + 1}): ${error instanceof Error ? error.message : "Unknown error"}`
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
