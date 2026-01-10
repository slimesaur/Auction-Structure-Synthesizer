// Prompt version types
export interface PromptVersion {
  versionId: string;
  versionNumber: number;
  content: string;
  description: string;
  createdAt: string;
  isActive: boolean;
}

// Diff suggestion types
export type DiffType = "add" | "modify" | "delete";

export interface DiffSuggestion {
  id: string;
  type: DiffType;
  lineStart: number;
  lineEnd: number;
  originalContent: string | null;
  suggestedContent: string | null;
  explanation: string;
}

// Extended suggestion with status for UI
export type SuggestionStatus = "pending" | "approved" | "declined";

export interface SuggestionWithStatus extends DiffSuggestion {
  status: SuggestionStatus;
}

// API response types
export interface SuggestionResponse {
  suggestions: DiffSuggestion[];
  summary: string;
  currentVersionId: string;
  currentContent: string;
}

export interface VersionListResponse {
  versions: PromptVersion[];
  total: number;
}

export interface SaveVersionResponse {
  message: string;
  version: PromptVersion;
}

export interface RollbackResponse {
  message: string;
  version: PromptVersion;
  rolledBackFrom: PromptVersion;
}

// Diff line for version comparison
export type DiffLineType = "unchanged" | "added" | "removed";

export interface DiffLine {
  type: DiffLineType;
  lineNumber: number | null;
  newLineNumber: number | null;
  content: string;
}

export interface VersionDiff {
  currentVersion: PromptVersion;
  compareVersion: PromptVersion;
  additions: number;
  deletions: number;
  diffLines: DiffLine[];
}
