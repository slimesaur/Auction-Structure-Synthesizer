import type { APIGatewayProxyResult } from "aws-lambda";
import { rollbackToVersion, getVersionById } from "../db";
import { jsonResponse, errorResponse } from "../utils";
import type { RollbackRequest } from "../../shared/prompt-enhancer-types";

export async function handleRollback(
  versionId: string,
  body: RollbackRequest
): Promise<APIGatewayProxyResult> {
  try {
    if (!versionId) {
      return errorResponse(400, "Version ID is required");
    }

    // Verify the version exists
    const targetVersion = await getVersionById(versionId);
    if (!targetVersion) {
      return errorResponse(404, `Version not found: ${versionId}`);
    }

    // Check if already active
    if (targetVersion.isActive) {
      return errorResponse(400, "Cannot rollback to already active version");
    }

    const { description } = body || {};

    const newVersion = await rollbackToVersion(versionId, description);

    return jsonResponse(201, {
      message: `Successfully rolled back to version ${targetVersion.versionNumber}`,
      version: newVersion,
      rolledBackFrom: targetVersion,
    });
  } catch (error) {
    console.error("Error rolling back:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to rollback"
    );
  }
}
