import React from "react";
import type { PromptVersion, VersionDiff } from "../../types/prompt-enhancer";
import { DiffViewer } from "./DiffViewer";

interface Props {
  version: PromptVersion;
  diff: VersionDiff;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading: boolean;
}

export function RollbackModal({
  version,
  diff,
  onConfirm,
  onCancel,
  isLoading,
}: Props) {
  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>Confirmar Rollback</h2>
          <button style={styles.closeButton} onClick={onCancel}>
            &times;
          </button>
        </div>

        <div style={styles.content}>
          <div style={styles.versionInfo}>
            <p style={styles.infoText}>
              Voce esta prestes a restaurar a <strong>versao {version.versionNumber}</strong>
            </p>
            <p style={styles.descriptionText}>
              "{version.description}"
            </p>
          </div>

          <div style={styles.diffStats}>
            <span style={{ ...styles.stat, color: "#28a745" }}>
              +{diff.additions} adicoes
            </span>
            <span style={{ ...styles.stat, color: "#dc3545" }}>
              -{diff.deletions} remocoes
            </span>
          </div>

          <div style={styles.diffContainer}>
            <DiffViewer diffLines={diff.diffLines} />
          </div>

          <p style={styles.warning}>
            Esta acao criara uma nova versao com o conteudo da versao selecionada.
          </p>
        </div>

        <div style={styles.actions}>
          <button
            style={styles.cancelButton}
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancelar
          </button>
          <button
            style={{
              ...styles.confirmButton,
              ...(isLoading ? styles.confirmButtonDisabled : {}),
            }}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? "Processando..." : "Confirmar Rollback"}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    padding: "20px",
  },
  modal: {
    backgroundColor: "white",
    borderRadius: "16px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
    width: "100%",
    maxWidth: "700px",
    maxHeight: "90vh",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    padding: "20px 24px",
    borderBottom: "1px solid #eee",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: "20px",
    fontWeight: "600",
    color: "#333",
    margin: 0,
  },
  closeButton: {
    width: "32px",
    height: "32px",
    border: "none",
    backgroundColor: "transparent",
    fontSize: "24px",
    color: "#666",
    cursor: "pointer",
    borderRadius: "4px",
  },
  content: {
    padding: "24px",
    flex: 1,
    overflow: "auto",
  },
  versionInfo: {
    marginBottom: "16px",
  },
  infoText: {
    fontSize: "16px",
    color: "#333",
    marginBottom: "8px",
  },
  descriptionText: {
    fontSize: "14px",
    color: "#666",
    fontStyle: "italic",
  },
  diffStats: {
    display: "flex",
    gap: "16px",
    marginBottom: "16px",
  },
  stat: {
    fontSize: "14px",
    fontWeight: "500",
  },
  diffContainer: {
    marginBottom: "16px",
    border: "1px solid #e0e0e0",
    borderRadius: "8px",
    overflow: "hidden",
    maxHeight: "300px",
    overflowY: "auto",
  },
  warning: {
    fontSize: "13px",
    color: "#666",
    backgroundColor: "#fff3cd",
    padding: "12px 16px",
    borderRadius: "8px",
    marginBottom: 0,
  },
  actions: {
    padding: "16px 24px",
    borderTop: "1px solid #eee",
    display: "flex",
    gap: "12px",
    justifyContent: "flex-end",
  },
  cancelButton: {
    padding: "10px 20px",
    backgroundColor: "transparent",
    color: "#666",
    border: "1px solid #ddd",
    borderRadius: "8px",
    fontSize: "14px",
    cursor: "pointer",
  },
  confirmButton: {
    padding: "10px 20px",
    backgroundColor: "#dc3545",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },
  confirmButtonDisabled: {
    backgroundColor: "#aaa",
    cursor: "not-allowed",
  },
};
