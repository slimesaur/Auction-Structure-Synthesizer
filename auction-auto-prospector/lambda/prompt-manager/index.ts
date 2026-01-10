import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { handleGetCurrent } from "./handlers/get-current";
import { handleListVersions } from "./handlers/list-versions";
import { handleGetVersion } from "./handlers/get-version";
import { handleGetDiff } from "./handlers/get-diff";
import { handleSuggest } from "./handlers/suggest";
import { handleSaveVersion } from "./handlers/save-version";
import { handleRollback } from "./handlers/rollback";
import { jsonResponse, errorResponse } from "./utils";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,X-Api-Key",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  };
}

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  console.log("Request:", JSON.stringify({
    method: event.httpMethod,
    path: event.path,
    pathParameters: event.pathParameters,
  }));

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: "",
    };
  }

  const { path, httpMethod: method } = event;

  try {
    // GET /prompts/current - Get active prompt
    if (method === "GET" && path === "/prompts/current") {
      return await handleGetCurrent();
    }

    // GET /prompts/versions - List all versions
    if (method === "GET" && path === "/prompts/versions") {
      return await handleListVersions(event.queryStringParameters);
    }

    // GET /prompts/versions/{id}/diff - Get diff between version and current
    if (method === "GET" && path.match(/^\/prompts\/versions\/[^/]+\/diff$/)) {
      const id = event.pathParameters?.id;
      if (!id) {
        return errorResponse(400, "Version ID is required");
      }
      return await handleGetDiff(id);
    }

    // GET /prompts/versions/{id} - Get specific version
    if (method === "GET" && path.match(/^\/prompts\/versions\/[^/]+$/)) {
      const id = event.pathParameters?.id;
      if (!id) {
        return errorResponse(400, "Version ID is required");
      }
      return await handleGetVersion(id);
    }

    // POST /prompts/suggest - Generate AI suggestions
    if (method === "POST" && path === "/prompts/suggest") {
      const body = JSON.parse(event.body || "{}");
      return await handleSuggest(body);
    }

    // POST /prompts/versions - Save new version
    if (method === "POST" && path === "/prompts/versions") {
      const body = JSON.parse(event.body || "{}");
      return await handleSaveVersion(body);
    }

    // POST /prompts/rollback/{id} - Rollback to version
    if (method === "POST" && path.match(/^\/prompts\/rollback\/[^/]+$/)) {
      const id = event.pathParameters?.id;
      if (!id) {
        return errorResponse(400, "Version ID is required");
      }
      const body = JSON.parse(event.body || "{}");
      return await handleRollback(id, body);
    }

    return errorResponse(404, "Not found");
  } catch (error) {
    console.error("Handler error:", error);

    if (error instanceof SyntaxError) {
      return errorResponse(400, "Invalid JSON in request body");
    }

    return errorResponse(
      500,
      error instanceof Error ? error.message : "Internal server error"
    );
  }
};
