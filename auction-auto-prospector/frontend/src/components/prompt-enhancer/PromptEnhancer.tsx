import React, { useState, useEffect, useCallback } from "react";
import { PromptViewer } from "./PromptViewer";
import { ChangeRequestForm } from "./ChangeRequestForm";
import { SuggestionsList } from "./SuggestionsList";
import { VersionList } from "./VersionList";
import { RollbackModal } from "./RollbackModal";
import * as promptApi from "../../services/prompt-api";
import type {
  PromptVersion,
  SuggestionWithStatus,
  VersionDiff,
} from "../../types/prompt-enhancer";

interface Props {
  apiKey: string;
}

type ViewState = "viewing" | "requesting" | "reviewing" | "saving";

export function PromptEnhancer({ apiKey }: Props) {
  const [viewState, setViewState] = useState<ViewState>("viewing");
  const [currentPrompt, setCurrentPrompt] = useState<PromptVersion | null>(null);
  const [versions, setVersions] = useState<PromptVersion[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestionWithStatus[]>([]);
  const [suggestionSummary, setSuggestionSummary] = useState("");
  const [currentContent, setCurrentContent] = useState("");
  const [rollbackVersion, setRollbackVersion] = useState<PromptVersion | null>(null);
  const [rollbackDiff, setRollbackDiff] = useState<VersionDiff | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!apiKey) return;
    setIsLoading(true);
    setError(null);
    try {
      const [current, versionList] = await Promise.all([
        promptApi.getCurrentPrompt(apiKey),
        promptApi.listVersions(apiKey),
      ]);
      setCurrentPrompt(current);
      setCurrentContent(current.content);
      setVersions(versionList.versions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prompt data");
    } finally {
      setIsLoading(false);
    }
  }, [apiKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRequestSuggestions = async (changeRequest: string) => {
    setViewState("requesting");
    setIsLoading(true);
    setError(null);
    setSuggestions([]);
    try {
      const response = await promptApi.requestSuggestions(changeRequest, apiKey);
      setSuggestions(
        response.suggestions.map((s) => ({ ...s, status: "pending" as const }))
      );
      setSuggestionSummary(response.summary);
      setCurrentContent(response.currentContent);
      setViewState("reviewing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate suggestions");
      setViewState("viewing");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionStatusChange = (
    id: string,
    status: "approved" | "declined"
  ) => {
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status } : s))
    );
  };

  const applyApprovedSuggestions = (): string => {
    const approvedSuggestions = suggestions
      .filter((s) => s.status === "approved")
      .sort((a, b) => b.lineStart - a.lineStart); // Apply from bottom to top

    const lines = currentContent.split("\n");

    for (const suggestion of approvedSuggestions) {
      const startIdx = suggestion.lineStart - 1;
      const deleteCount = suggestion.lineEnd - suggestion.lineStart + 1;

      if (suggestion.type === "delete") {
        lines.splice(startIdx, deleteCount);
      } else if (suggestion.type === "add" && suggestion.suggestedContent) {
        // Split suggested content into lines and insert after the specified line
        const newLines = suggestion.suggestedContent.split("\n");
        lines.splice(startIdx + 1, 0, ...newLines);
      } else if (suggestion.type === "modify" && suggestion.suggestedContent) {
        // Split suggested content into lines and replace the specified range
        const newLines = suggestion.suggestedContent.split("\n");
        lines.splice(startIdx, deleteCount, ...newLines);
      }
    }

    return lines.join("\n");
  };

  const handleSaveChanges = async (description: string) => {
    const approvedCount = suggestions.filter((s) => s.status === "approved").length;
    if (approvedCount === 0) {
      setError("Aprove pelo menos uma sugestao antes de salvar");
      return;
    }

    setViewState("saving");
    setIsLoading(true);
    setError(null);
    try {
      const newContent = applyApprovedSuggestions();
      await promptApi.saveVersion(newContent, description, apiKey);
      setSuccessMessage("Nova versao salva com sucesso!");
      setSuggestions([]);
      setViewState("viewing");
      await loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save version");
      setViewState("reviewing");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelReview = () => {
    setSuggestions([]);
    setSuggestionSummary("");
    setViewState("viewing");
  };

  const handleViewRollback = async (version: PromptVersion) => {
    setIsLoading(true);
    setError(null);
    try {
      const diff = await promptApi.getVersionDiff(version.versionId, apiKey);
      setRollbackVersion(version);
      setRollbackDiff(diff);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load version diff");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmRollback = async () => {
    if (!rollbackVersion) return;
    setIsLoading(true);
    setError(null);
    try {
      await promptApi.rollbackToVersion(rollbackVersion.versionId, apiKey);
      setSuccessMessage(`Rollback para versao ${rollbackVersion.versionNumber} realizado!`);
      setRollbackVersion(null);
      setRollbackDiff(null);
      await loadData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rollback");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelRollback = () => {
    setRollbackVersion(null);
    setRollbackDiff(null);
  };

  if (isLoading && !currentPrompt) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.loadingContainer}>
            <div style={styles.spinner}></div>
            <p>Carregando...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.mainContent}>
        <div style={styles.card}>
          <div style={styles.header}>
            <h1 style={styles.headerTitle}>Prompt Enhancer</h1>
            <p style={styles.subtitle}>
              Melhore o prompt de extracao com sugestoes de IA
            </p>
          </div>

          {error && <div style={styles.error}>{error}</div>}
          {successMessage && <div style={styles.success}>{successMessage}</div>}

          {viewState === "viewing" && currentPrompt && (
            <>
              <PromptViewer content={currentPrompt.content} />
              <ChangeRequestForm
                onSubmit={handleRequestSuggestions}
                isLoading={isLoading}
              />
            </>
          )}

          {viewState === "requesting" && (
            <div style={styles.loadingContainer}>
              <div style={styles.spinner}></div>
              <p>Gerando sugestoes com IA...</p>
            </div>
          )}

          {viewState === "reviewing" && (
            <>
              <div style={styles.summaryBox}>
                <h3 style={styles.summaryTitle}>Resumo das Sugestoes</h3>
                <p style={styles.summaryText}>{suggestionSummary}</p>
              </div>
              <SuggestionsList
                suggestions={suggestions}
                onStatusChange={handleSuggestionStatusChange}
              />
              <div style={styles.actionButtons}>
                <button
                  style={styles.saveButton}
                  onClick={() => {
                    const desc = prompt("Descreva as mudancas (min 5 caracteres):");
                    if (desc && desc.length >= 5) {
                      handleSaveChanges(desc);
                    }
                  }}
                  disabled={isLoading}
                >
                  Salvar Mudancas Aprovadas
                </button>
                <button
                  style={styles.cancelButton}
                  onClick={handleCancelReview}
                  disabled={isLoading}
                >
                  Cancelar
                </button>
              </div>
            </>
          )}

          {viewState === "saving" && (
            <div style={styles.loadingContainer}>
              <div style={styles.spinner}></div>
              <p>Salvando nova versao...</p>
            </div>
          )}
        </div>
      </div>

      <div style={styles.sidebar}>
        <VersionList
          versions={versions}
          currentVersionId={currentPrompt?.versionId}
          onSelectVersion={handleViewRollback}
          isLoading={isLoading}
        />
      </div>

      {rollbackVersion && rollbackDiff && (
        <RollbackModal
          version={rollbackVersion}
          diff={rollbackDiff}
          onConfirm={handleConfirmRollback}
          onCancel={handleCancelRollback}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    gap: "24px",
    width: "100%",
    maxWidth: "1200px",
    padding: "20px",
  },
  mainContent: {
    flex: 1,
    minWidth: 0,
  },
  sidebar: {
    width: "300px",
    flexShrink: 0,
  },
  card: {
    backgroundColor: "white",
    borderRadius: "16px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
    overflow: "hidden",
  },
  header: {
    padding: "24px",
    borderBottom: "1px solid #eee",
  },
  headerTitle: {
    fontSize: "24px",
    fontWeight: "700",
    color: "#333",
    marginBottom: "8px",
  },
  subtitle: {
    fontSize: "14px",
    color: "#666",
  },
  error: {
    backgroundColor: "#f8d7da",
    color: "#721c24",
    padding: "12px 24px",
    fontSize: "14px",
  },
  success: {
    backgroundColor: "#d4edda",
    color: "#155724",
    padding: "12px 24px",
    fontSize: "14px",
  },
  loadingContainer: {
    padding: "60px 24px",
    textAlign: "center",
    color: "#666",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "4px solid #eee",
    borderTopColor: "#667eea",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
    margin: "0 auto 16px",
  },
  summaryBox: {
    padding: "16px 24px",
    backgroundColor: "#f0f4ff",
    borderBottom: "1px solid #e0e7ff",
  },
  summaryTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#4f46e5",
    marginBottom: "8px",
  },
  summaryText: {
    fontSize: "14px",
    color: "#555",
    lineHeight: "1.5",
  },
  actionButtons: {
    padding: "24px",
    display: "flex",
    gap: "12px",
    borderTop: "1px solid #eee",
  },
  saveButton: {
    flex: 1,
    padding: "12px 24px",
    backgroundColor: "#28a745",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  cancelButton: {
    flex: 1,
    padding: "12px 24px",
    backgroundColor: "transparent",
    color: "#666",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "14px",
    cursor: "pointer",
  },
};
