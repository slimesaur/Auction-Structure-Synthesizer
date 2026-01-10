import type { APIGatewayProxyResult } from "aws-lambda";
import { createVersion } from "../db";
import { jsonResponse, errorResponse } from "../utils";
import type { SaveVersionRequest } from "../../shared/prompt-enhancer-types";

export async function handleSaveVersion(
  body: SaveVersionRequest
): Promise<APIGatewayProxyResult> {
  try {
    const { content, description } = body;

    if (!content || typeof content !== "string") {
      return errorResponse(400, "content is required and must be a string");
    }

    if (!description || typeof description !== "string") {
      return errorResponse(400, "description is required and must be a string");
    }

    if (content.trim().length < 50) {
      return errorResponse(400, "content must be at least 50 characters");
    }

    if (description.trim().length < 5) {
      return errorResponse(400, "description must be at least 5 characters");
    }

    if (description.length > 500) {
      return errorResponse(400, "description must be at most 500 characters");
    }

    const newVersion = await createVersion(content.trim(), description.trim());

    return jsonResponse(201, {
      message: "Version created successfully",
      version: newVersion,
    });
  } catch (error) {
    console.error("Error saving version:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to save version"
    );
  }
}
