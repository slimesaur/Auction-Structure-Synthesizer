import type { APIGatewayProxyResult } from "aws-lambda";
import { getVersionById } from "../db";
import { jsonResponse, errorResponse } from "../utils";

export async function handleGetVersion(
  versionId: string
): Promise<APIGatewayProxyResult> {
  try {
    if (!versionId) {
      return errorResponse(400, "Version ID is required");
    }

    const version = await getVersionById(versionId);

    if (!version) {
      return errorResponse(404, `Version not found: ${versionId}`);
    }

    return jsonResponse(200, version);
  } catch (error) {
    console.error("Error getting version:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to get version"
    );
  }
}
