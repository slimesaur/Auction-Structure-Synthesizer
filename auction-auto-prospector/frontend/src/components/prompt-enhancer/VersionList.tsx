import React from "react";
import type { PromptVersion } from "../../types/prompt-enhancer";

interface Props {
  versions: PromptVersion[];
  currentVersionId?: string;
  onSelectVersion: (version: PromptVersion) => void;
  isLoading: boolean;
}

export function VersionList({
  versions,
  currentVersionId,
  onSelectVersion,
  isLoading,
}: Props) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Historico de Versoes</h3>
        <span style={styles.count}>{versions.length} versoes</span>
      </div>

      <div style={styles.list}>
        {versions.map((version) => {
          const isCurrent = version.versionId === currentVersionId;
          return (
            <div
              key={version.versionId}
              style={{
                ...styles.item,
                ...(isCurrent ? styles.itemCurrent : {}),
              }}
            >
              <div style={styles.itemHeader}>
                <span style={styles.versionNumber}>
                  v{version.versionNumber}
                </span>
                {isCurrent && <span style={styles.currentBadge}>Atual</span>}
              </div>
              <p style={styles.description}>{version.description}</p>
              <span style={styles.date}>{formatDate(version.createdAt)}</span>
              {!isCurrent && (
                <button
                  style={styles.rollbackButton}
                  onClick={() => onSelectVersion(version)}
                  disabled={isLoading}
                >
                  Rollback
                </button>
              )}
            </div>
          );
        })}

        {versions.length === 0 && (
          <p style={styles.empty}>Nenhuma versao encontrada</p>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    backgroundColor: "white",
    borderRadius: "16px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
    overflow: "hidden",
  },
  header: {
    padding: "16px 20px",
    borderBottom: "1px solid #eee",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#333",
    margin: 0,
  },
  count: {
    fontSize: "12px",
    color: "#888",
  },
  list: {
    maxHeight: "500px",
    overflowY: "auto",
  },
  item: {
    padding: "16px 20px",
    borderBottom: "1px solid #f0f0f0",
  },
  itemCurrent: {
    backgroundColor: "#f0f4ff",
    borderLeft: "3px solid #667eea",
  },
  itemHeader: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginBottom: "8px",
  },
  versionNumber: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
  },
  currentBadge: {
    padding: "2px 8px",
    backgroundColor: "#667eea",
    color: "white",
    borderRadius: "4px",
    fontSize: "10px",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  description: {
    fontSize: "13px",
    color: "#555",
    margin: "0 0 8px 0",
    lineHeight: "1.4",
    overflow: "hidden",
    textOverflow: "ellipsis",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  },
  date: {
    fontSize: "11px",
    color: "#888",
    display: "block",
    marginBottom: "8px",
  },
  rollbackButton: {
    padding: "6px 12px",
    backgroundColor: "transparent",
    color: "#667eea",
    border: "1px solid #667eea",
    borderRadius: "4px",
    fontSize: "12px",
    cursor: "pointer",
  },
  empty: {
    padding: "40px 20px",
    textAlign: "center",
    color: "#888",
    fontSize: "14px",
  },
};
