import { AuctionDataSchema, type AuctionData } from "./types.js";
import { ZodError } from "zod";

export interface ValidationResult {
  success: boolean;
  data?: AuctionData;
  error?: string;
}

export function parseAndValidate(jsonString: string): ValidationResult {
  // Clean up the response - remove markdown code blocks if present
  let cleaned = jsonString.trim();

  // Remove markdown code blocks
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }

  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }

  cleaned = cleaned.trim();

  // Try to parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (e) {
    return {
      success: false,
      error: `Invalid JSON: ${e instanceof Error ? e.message : "Unknown parse error"}`,
    };
  }

  // Validate with Zod schema
  try {
    const validated = AuctionDataSchema.parse(parsed);
    return {
      success: true,
      data: validated,
    };
  } catch (e) {
    if (e instanceof ZodError) {
      const issues = e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
      return {
        success: false,
        error: `Validation failed: ${issues}`,
      };
    }
    return {
      success: false,
      error: `Validation error: ${e instanceof Error ? e.message : "Unknown error"}`,
    };
  }
}

export function isValidAuctionData(data: unknown): data is AuctionData {
  const result = AuctionDataSchema.safeParse(data);
  return result.success;
}
