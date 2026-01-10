import type { APIGatewayProxyResult } from "aws-lambda";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { getActiveVersion } from "../db";
import { buildSuggestionPrompt } from "../suggestion-prompt";
import { jsonResponse, errorResponse } from "../utils";
import type {
  GenerateSuggestionsRequest,
  SuggestionResponse,
} from "../../shared/prompt-enhancer-types";
import { SuggestionResponseSchema } from "../../shared/prompt-enhancer-types";

const MODEL_ID = process.env.BEDROCK_MODEL_ID || "us.anthropic.claude-3-7-sonnet-20250219-v1:0";
const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || "us-east-1",
});

export async function handleSuggest(
  body: GenerateSuggestionsRequest
): Promise<APIGatewayProxyResult> {
  try {
    const { changeRequest } = body;

    if (!changeRequest || typeof changeRequest !== "string") {
      return errorResponse(400, "changeRequest is required and must be a string");
    }

    if (changeRequest.trim().length < 10) {
      return errorResponse(400, "changeRequest must be at least 10 characters");
    }

    if (changeRequest.length > 2000) {
      return errorResponse(400, "changeRequest must be at most 2000 characters");
    }

    // Get current active prompt
    const activeVersion = await getActiveVersion();
    if (!activeVersion) {
      return errorResponse(404, "No active prompt version found");
    }

    // Build the meta-prompt for suggestion generation
    const suggestionPrompt = buildSuggestionPrompt(
      activeVersion.content,
      changeRequest
    );

    // Call Bedrock
    const command = new ConverseCommand({
      modelId: MODEL_ID,
      messages: [
        {
          role: "user",
          content: [{ text: suggestionPrompt }],
        },
      ],
      inferenceConfig: {
        maxTokens: 4096,
        temperature: 0.2, // Low temperature for consistent structured output
      },
    });

    const response = await bedrockClient.send(command);
    const textContent = response.output?.message?.content?.find(
      (c) => "text" in c
    );

    if (!textContent || !("text" in textContent)) {
      return errorResponse(500, "No response from Bedrock");
    }

    // Parse and validate the response
    let suggestionResponse: SuggestionResponse;
    try {
      const parsed = JSON.parse(textContent.text);
      suggestionResponse = SuggestionResponseSchema.parse(parsed);
    } catch (parseError) {
      console.error("Failed to parse Bedrock response:", textContent.text);
      return errorResponse(
        500,
        "Failed to parse AI response. Please try again."
      );
    }

    return jsonResponse(200, {
      ...suggestionResponse,
      currentVersionId: activeVersion.versionId,
      currentContent: activeVersion.content,
    });
  } catch (error) {
    console.error("Error generating suggestions:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to generate suggestions"
    );
  }
}
