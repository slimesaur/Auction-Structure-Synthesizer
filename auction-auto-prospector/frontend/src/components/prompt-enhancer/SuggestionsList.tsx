import React from "react";
import { SuggestionCard } from "./SuggestionCard";
import type { SuggestionWithStatus } from "../../types/prompt-enhancer";

interface Props {
  suggestions: SuggestionWithStatus[];
  onStatusChange: (id: string, status: "approved" | "declined") => void;
}

export function SuggestionsList({ suggestions, onStatusChange }: Props) {
  const approvedCount = suggestions.filter((s) => s.status === "approved").length;
  const declinedCount = suggestions.filter((s) => s.status === "declined").length;
  const pendingCount = suggestions.filter((s) => s.status === "pending").length;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Sugestoes ({suggestions.length})</h3>
        <div style={styles.stats}>
          <span style={{ ...styles.stat, color: "#28a745" }}>
            {approvedCount} aprovadas
          </span>
          <span style={{ ...styles.stat, color: "#dc3545" }}>
            {declinedCount} recusadas
          </span>
          <span style={{ ...styles.stat, color: "#666" }}>
            {pendingCount} pendentes
          </span>
        </div>
      </div>
      <div style={styles.list}>
        {suggestions.map((suggestion) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            onStatusChange={(status) => onStatusChange(suggestion.id, status)}
          />
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: "24px",
    borderBottom: "1px solid #eee",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  title: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#333",
    margin: 0,
  },
  stats: {
    display: "flex",
    gap: "16px",
  },
  stat: {
    fontSize: "12px",
    fontWeight: "500",
  },
  list: {},
};
