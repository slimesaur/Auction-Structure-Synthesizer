import type { APIGatewayProxyResult } from "aws-lambda";
import { getVersionById, getActiveVersion } from "../db";
import { jsonResponse, errorResponse } from "../utils";
import type { VersionDiff, DiffLine } from "../../shared/prompt-enhancer-types";

function computeDiff(oldContent: string, newContent: string): DiffLine[] {
  const oldLines = oldContent.split("\n");
  const newLines = newContent.split("\n");
  const diffLines: DiffLine[] = [];

  // Simple line-by-line diff (LCS-based diff would be more accurate but complex)
  let oldIdx = 0;
  let newIdx = 0;

  while (oldIdx < oldLines.length || newIdx < newLines.length) {
    if (oldIdx >= oldLines.length) {
      // Remaining lines are additions
      diffLines.push({
        type: "added",
        lineNumber: null,
        newLineNumber: newIdx + 1,
        content: newLines[newIdx],
      });
      newIdx++;
    } else if (newIdx >= newLines.length) {
      // Remaining lines are removals
      diffLines.push({
        type: "removed",
        lineNumber: oldIdx + 1,
        newLineNumber: null,
        content: oldLines[oldIdx],
      });
      oldIdx++;
    } else if (oldLines[oldIdx] === newLines[newIdx]) {
      // Lines are equal
      diffLines.push({
        type: "unchanged",
        lineNumber: oldIdx + 1,
        newLineNumber: newIdx + 1,
        content: oldLines[oldIdx],
      });
      oldIdx++;
      newIdx++;
    } else {
      // Lines differ - check if it's a modification or add/remove
      // Look ahead to find if the old line exists later in new content
      const oldLineInNew = newLines.slice(newIdx).indexOf(oldLines[oldIdx]);
      const newLineInOld = oldLines.slice(oldIdx).indexOf(newLines[newIdx]);

      if (oldLineInNew === -1 && newLineInOld === -1) {
        // Both lines are unique - treat as modification (remove old, add new)
        diffLines.push({
          type: "removed",
          lineNumber: oldIdx + 1,
          newLineNumber: null,
          content: oldLines[oldIdx],
        });
        diffLines.push({
          type: "added",
          lineNumber: null,
          newLineNumber: newIdx + 1,
          content: newLines[newIdx],
        });
        oldIdx++;
        newIdx++;
      } else if (oldLineInNew !== -1 && (newLineInOld === -1 || oldLineInNew <= newLineInOld)) {
        // New lines were added
        diffLines.push({
          type: "added",
          lineNumber: null,
          newLineNumber: newIdx + 1,
          content: newLines[newIdx],
        });
        newIdx++;
      } else {
        // Old lines were removed
        diffLines.push({
          type: "removed",
          lineNumber: oldIdx + 1,
          newLineNumber: null,
          content: oldLines[oldIdx],
        });
        oldIdx++;
      }
    }
  }

  return diffLines;
}

export async function handleGetDiff(
  versionId: string
): Promise<APIGatewayProxyResult> {
  try {
    if (!versionId) {
      return errorResponse(400, "Version ID is required");
    }

    const [compareVersion, currentVersion] = await Promise.all([
      getVersionById(versionId),
      getActiveVersion(),
    ]);

    if (!compareVersion) {
      return errorResponse(404, `Version not found: ${versionId}`);
    }

    if (!currentVersion) {
      return errorResponse(404, "No active prompt version found");
    }

    const diffLines = computeDiff(currentVersion.content, compareVersion.content);
    const additions = diffLines.filter((d) => d.type === "added").length;
    const deletions = diffLines.filter((d) => d.type === "removed").length;

    const diff: VersionDiff = {
      currentVersion,
      compareVersion,
      additions,
      deletions,
      diffLines,
    };

    return jsonResponse(200, diff);
  } catch (error) {
    console.error("Error computing diff:", error);
    return errorResponse(
      500,
      error instanceof Error ? error.message : "Failed to compute diff"
    );
  }
}
