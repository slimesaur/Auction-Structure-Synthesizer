import { z } from "zod";

// Diff suggestion types
export const DiffTypeSchema = z.enum(["add", "modify", "delete"]);
export type DiffType = z.infer<typeof DiffTypeSchema>;

export const DiffSuggestionSchema = z.object({
  id: z.string(),
  type: DiffTypeSchema,
  lineStart: z.number().int().positive(),
  lineEnd: z.number().int().positive(),
  originalContent: z.string().nullable(),
  suggestedContent: z.string().nullable(),
  explanation: z.string(),
});
export type DiffSuggestion = z.infer<typeof DiffSuggestionSchema>;

export const SuggestionResponseSchema = z.object({
  suggestions: z.array(DiffSuggestionSchema),
  summary: z.string(),
});
export type SuggestionResponse = z.infer<typeof SuggestionResponseSchema>;

// Prompt version types
export const PromptVersionSchema = z.object({
  versionId: z.string(),
  versionNumber: z.number().int().positive(),
  content: z.string(),
  description: z.string(),
  createdAt: z.string(),
  isActive: z.boolean(),
});
export type PromptVersion = z.infer<typeof PromptVersionSchema>;

// DynamoDB record type (internal)
export interface PromptVersionRecord {
  PK: string;
  SK: string;
  versionId: string;
  versionNumber: number;
  content: string;
  description: string;
  createdAt: string;
  isActive: boolean;
}

// API Request types
export interface GenerateSuggestionsRequest {
  changeRequest: string;
}

export interface SaveVersionRequest {
  content: string;
  description: string;
}

export interface RollbackRequest {
  description?: string;
}

// API Response types
export interface VersionListResponse {
  versions: PromptVersion[];
  total: number;
}

export interface VersionDiff {
  currentVersion: PromptVersion;
  compareVersion: PromptVersion;
  additions: number;
  deletions: number;
  diffLines: DiffLine[];
}

export interface DiffLine {
  type: "unchanged" | "added" | "removed";
  lineNumber: number | null;
  newLineNumber: number | null;
  content: string;
}
