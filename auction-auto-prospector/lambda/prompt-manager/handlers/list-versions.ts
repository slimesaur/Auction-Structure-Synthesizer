import type { APIGatewayProxyResult } from "aws-lambda";
import { listVersions } from "../db";
import { jsonResponse, errorResponse } from "../utils";

interface QueryParams {
  limit?: string;
  offset?: string;
}

export async function handleListVersions(
  queryParams: QueryParams | null
): Promise<APIGatewayProxyResult> {
  try {
    const limit = queryParams?.limit ? parseInt(queryParams.limit, 10) : 20;
    const offset = queryParams?.offset ? parseInt(queryParams.offset, 10) : 0;

    if (isNaN(limit) || limit < 1 || limit > 100) {
      return errorResponse(400, "Invalid limit parameter (must be 1-100)");
    }

    if (isNaN(offset) || offset < 0) {
      return errorResponse(400, "Invalid offset parameter (must be >= 0)");
    }

    const result = await listVersions(limit, offset);
    return jsonResponse(200, result);
  } catch (error) {
    console.error("Error listing versions:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to list versions"
    );
  }
}
