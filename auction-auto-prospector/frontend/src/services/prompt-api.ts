import type {
  PromptVersion,
  SuggestionResponse,
  VersionListResponse,
  SaveVersionResponse,
  RollbackResponse,
  VersionDiff,
} from "../types/prompt-enhancer";

const API_BASE_URL = import.meta.env.VITE_API_URL || "";

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error.error || "Request failed");
  }
  return response.json();
}

export async function getCurrentPrompt(apiKey: string): Promise<PromptVersion> {
  const response = await fetch(`${API_BASE_URL}/prompts/current`, {
    method: "GET",
    headers: {
      "X-Api-Key": apiKey,
    },
  });
  return handleResponse<PromptVersion>(response);
}

export async function listVersions(
  apiKey: string,
  limit = 20,
  offset = 0
): Promise<VersionListResponse> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  });
  const response = await fetch(`${API_BASE_URL}/prompts/versions?${params}`, {
    method: "GET",
    headers: {
      "X-Api-Key": apiKey,
    },
  });
  return handleResponse<VersionListResponse>(response);
}

export async function getVersion(
  versionId: string,
  apiKey: string
): Promise<PromptVersion> {
  const response = await fetch(`${API_BASE_URL}/prompts/versions/${versionId}`, {
    method: "GET",
    headers: {
      "X-Api-Key": apiKey,
    },
  });
  return handleResponse<PromptVersion>(response);
}

export async function getVersionDiff(
  versionId: string,
  apiKey: string
): Promise<VersionDiff> {
  const response = await fetch(`${API_BASE_URL}/prompts/versions/${versionId}/diff`, {
    method: "GET",
    headers: {
      "X-Api-Key": apiKey,
    },
  });
  return handleResponse<VersionDiff>(response);
}

export async function requestSuggestions(
  changeRequest: string,
  apiKey: string
): Promise<SuggestionResponse> {
  const response = await fetch(`${API_BASE_URL}/prompts/suggest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify({ changeRequest }),
  });
  return handleResponse<SuggestionResponse>(response);
}

export async function saveVersion(
  content: string,
  description: string,
  apiKey: string
): Promise<SaveVersionResponse> {
  const response = await fetch(`${API_BASE_URL}/prompts/versions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify({ content, description }),
  });
  return handleResponse<SaveVersionResponse>(response);
}

export async function rollbackToVersion(
  versionId: string,
  apiKey: string,
  description?: string
): Promise<RollbackResponse> {
  const response = await fetch(`${API_BASE_URL}/prompts/rollback/${versionId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify({ description }),
  });
  return handleResponse<RollbackResponse>(response);
}
