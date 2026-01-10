const API_BASE_URL = import.meta.env.VITE_API_URL || "";

interface CreateJobResponse {
  jobId: string;
  uploadUrls: Record<string, string>;
}

interface StartJobResponse {
  message: string;
  jobId: string;
  executionArn: string;
}

interface JobStatusResponse {
  jobId: string;
  status: "pending" | "processing" | "completed" | "failed";
  files: string[];
  createdAt: string;
}

interface DownloadResponse {
  jobId: string;
  downloadUrl: string;
}

export async function createJob(
  fileNames: string[],
  apiKey: string
): Promise<CreateJobResponse> {
  const response = await fetch(`${API_BASE_URL}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
    body: JSON.stringify({ fileNames }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to create job");
  }

  return response.json();
}

export async function uploadFile(url: string, file: File): Promise<void> {
  const response = await fetch(url, {
    method: "PUT",
    headers: {
      "Content-Type": "application/pdf",
    },
    body: file,
  });

  if (!response.ok) {
    throw new Error(`Failed to upload ${file.name}`);
  }
}

export async function startJob(
  jobId: string,
  apiKey: string
): Promise<StartJobResponse> {
  const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to start job");
  }

  return response.json();
}

export async function getJobStatus(
  jobId: string,
  apiKey: string
): Promise<JobStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/status`, {
    method: "GET",
    headers: {
      "X-Api-Key": apiKey,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to get job status");
  }

  return response.json();
}

export async function getDownloadUrl(
  jobId: string,
  apiKey: string
): Promise<DownloadResponse> {
  const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/download`, {
    method: "GET",
    headers: {
      "X-Api-Key": apiKey,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Results not ready");
  }

  return response.json();
}
