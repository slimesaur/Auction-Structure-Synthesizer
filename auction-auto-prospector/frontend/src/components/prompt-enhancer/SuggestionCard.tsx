import React from "react";
import type { SuggestionWithStatus } from "../../types/prompt-enhancer";

interface Props {
  suggestion: SuggestionWithStatus;
  onStatusChange: (status: "approved" | "declined") => void;
}

export function SuggestionCard({ suggestion, onStatusChange }: Props) {
  const getTypeLabel = () => {
    switch (suggestion.type) {
      case "add":
        return "Adicionar";
      case "modify":
        return "Modificar";
      case "delete":
        return "Remover";
      default:
        return suggestion.type;
    }
  };

  const getTypeColor = () => {
    switch (suggestion.type) {
      case "add":
        return "#28a745";
      case "modify":
        return "#ffc107";
      case "delete":
        return "#dc3545";
      default:
        return "#666";
    }
  };

  const getStatusStyle = (): React.CSSProperties => {
    switch (suggestion.status) {
      case "approved":
        return { backgroundColor: "#d4edda", borderColor: "#28a745" };
      case "declined":
        return { backgroundColor: "#f8d7da", borderColor: "#dc3545", opacity: 0.6 };
      default:
        return {};
    }
  };

  return (
    <div style={{ ...styles.card, ...getStatusStyle() }}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <span
            style={{
              ...styles.typeBadge,
              backgroundColor: getTypeColor(),
            }}
          >
            {getTypeLabel()}
          </span>
          <span style={styles.lineInfo}>
            Linha{suggestion.lineStart !== suggestion.lineEnd ? "s" : ""}{" "}
            {suggestion.lineStart}
            {suggestion.lineStart !== suggestion.lineEnd && `-${suggestion.lineEnd}`}
          </span>
        </div>
        {suggestion.status !== "pending" && (
          <span
            style={{
              ...styles.statusBadge,
              backgroundColor:
                suggestion.status === "approved" ? "#28a745" : "#dc3545",
            }}
          >
            {suggestion.status === "approved" ? "Aprovado" : "Recusado"}
          </span>
        )}
      </div>

      <p style={styles.explanation}>{suggestion.explanation}</p>

      <div style={styles.diffContainer}>
        {suggestion.originalContent && (
          <div style={styles.diffBlock}>
            <span style={styles.diffLabel}>Antes:</span>
            <pre style={{ ...styles.diffCode, ...styles.diffRemoved }}>
              {suggestion.originalContent}
            </pre>
          </div>
        )}
        {suggestion.suggestedContent && (
          <div style={styles.diffBlock}>
            <span style={styles.diffLabel}>Depois:</span>
            <pre style={{ ...styles.diffCode, ...styles.diffAdded }}>
              {suggestion.suggestedContent}
            </pre>
          </div>
        )}
      </div>

      {suggestion.status === "pending" && (
        <div style={styles.actions}>
          <button
            style={{ ...styles.actionButton, ...styles.approveButton }}
            onClick={() => onStatusChange("approved")}
          >
            Aprovar
          </button>
          <button
            style={{ ...styles.actionButton, ...styles.declineButton }}
            onClick={() => onStatusChange("declined")}
          >
            Recusar
          </button>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    backgroundColor: "white",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
    marginBottom: "12px",
    overflow: "hidden",
    transition: "all 0.2s ease",
  },
  header: {
    padding: "12px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "1px solid #eee",
    backgroundColor: "#f9f9f9",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  typeBadge: {
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: "600",
    color: "white",
  },
  lineInfo: {
    fontSize: "12px",
    color: "#666",
  },
  statusBadge: {
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "11px",
    fontWeight: "600",
    color: "white",
  },
  explanation: {
    padding: "12px 16px",
    fontSize: "14px",
    color: "#333",
    lineHeight: "1.5",
    margin: 0,
  },
  diffContainer: {
    padding: "0 16px 12px",
  },
  diffBlock: {
    marginBottom: "8px",
  },
  diffLabel: {
    display: "block",
    fontSize: "11px",
    fontWeight: "600",
    color: "#666",
    marginBottom: "4px",
    textTransform: "uppercase",
  },
  diffCode: {
    margin: 0,
    padding: "8px 12px",
    fontSize: "12px",
    fontFamily: "monospace",
    borderRadius: "4px",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    lineHeight: "1.4",
  },
  diffRemoved: {
    backgroundColor: "#ffeef0",
    border: "1px solid #ffc9c9",
    color: "#c62828",
  },
  diffAdded: {
    backgroundColor: "#e8f5e9",
    border: "1px solid #a5d6a7",
    color: "#2e7d32",
  },
  actions: {
    padding: "12px 16px",
    display: "flex",
    gap: "8px",
    borderTop: "1px solid #eee",
    backgroundColor: "#f9f9f9",
  },
  actionButton: {
    flex: 1,
    padding: "8px 16px",
    border: "none",
    borderRadius: "6px",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "opacity 0.2s",
  },
  approveButton: {
    backgroundColor: "#28a745",
    color: "white",
  },
  declineButton: {
    backgroundColor: "#dc3545",
    color: "white",
  },
};
