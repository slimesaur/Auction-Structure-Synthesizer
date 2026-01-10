import type { APIGatewayProxyResult } from "aws-lambda";
import { getActiveVersion } from "../db";
import { jsonResponse, errorResponse } from "../utils";

export async function handleGetCurrent(): Promise<APIGatewayProxyResult> {
  try {
    const activeVersion = await getActiveVersion();

    if (!activeVersion) {
      return errorResponse(404, "No active prompt version found");
    }

    return jsonResponse(200, activeVersion);
  } catch (error) {
    console.error("Error getting current prompt:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to get current prompt"
    );
  }
}
