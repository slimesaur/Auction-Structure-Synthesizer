import React, { useCallback, useState } from "react";

interface FileUploaderProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  disabled?: boolean;
}

export function FileUploader({ files, onFilesChange, disabled }: FileUploaderProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) {
      setIsDragOver(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);

      if (disabled) return;

      const droppedFiles = Array.from(e.dataTransfer.files).filter(
        (file) => file.type === "application/pdf"
      );

      if (droppedFiles.length > 0) {
        onFilesChange([...files, ...droppedFiles]);
      }
    },
    [files, onFilesChange, disabled]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        const selectedFiles = Array.from(e.target.files);
        onFilesChange([...files, ...selectedFiles]);
      }
    },
    [files, onFilesChange]
  );

  const removeFile = useCallback(
    (index: number) => {
      const newFiles = files.filter((_, i) => i !== index);
      onFilesChange(newFiles);
    },
    [files, onFilesChange]
  );

  return (
    <div style={styles.container}>
      <div
        style={{
          ...styles.dropzone,
          ...(isDragOver ? styles.dropzoneActive : {}),
          ...(disabled ? styles.dropzoneDisabled : {}),
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".pdf"
          multiple
          onChange={handleFileSelect}
          style={styles.fileInput}
          disabled={disabled}
          id="file-input"
        />
        <label htmlFor="file-input" style={styles.dropzoneLabel}>
          <svg
            style={styles.uploadIcon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span style={styles.dropzoneText}>
            Arraste arquivos PDF aqui ou clique para selecionar
          </span>
          <span style={styles.dropzoneHint}>Maximo de 20 arquivos por vez</span>
        </label>
      </div>

      {files.length > 0 && (
        <div style={styles.fileList}>
          <h4 style={styles.fileListTitle}>Arquivos selecionados ({files.length})</h4>
          {files.map((file, index) => (
            <div key={index} style={styles.fileItem}>
              <svg
                style={styles.pdfIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span style={styles.fileName}>{file.name}</span>
              <button
                style={styles.removeButton}
                onClick={() => removeFile(index)}
                disabled={disabled}
                type="button"
              >
                X
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: "100%",
  },
  dropzone: {
    border: "2px dashed #ccc",
    borderRadius: "12px",
    padding: "40px 20px",
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s ease",
    backgroundColor: "#fafafa",
  },
  dropzoneActive: {
    borderColor: "#667eea",
    backgroundColor: "#f0f0ff",
  },
  dropzoneDisabled: {
    opacity: 0.6,
    cursor: "not-allowed",
  },
  fileInput: {
    display: "none",
  },
  dropzoneLabel: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "12px",
    cursor: "inherit",
  },
  uploadIcon: {
    width: "48px",
    height: "48px",
    color: "#667eea",
  },
  dropzoneText: {
    fontSize: "16px",
    color: "#555",
  },
  dropzoneHint: {
    fontSize: "12px",
    color: "#888",
  },
  fileList: {
    marginTop: "20px",
    padding: "15px",
    backgroundColor: "#f9f9f9",
    borderRadius: "8px",
  },
  fileListTitle: {
    fontSize: "14px",
    color: "#555",
    marginBottom: "12px",
  },
  fileItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "8px 12px",
    backgroundColor: "white",
    borderRadius: "6px",
    marginBottom: "8px",
    boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
  },
  pdfIcon: {
    width: "20px",
    height: "20px",
    color: "#dc3545",
    flexShrink: 0,
  },
  fileName: {
    flex: 1,
    fontSize: "14px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  removeButton: {
    background: "none",
    border: "none",
    color: "#888",
    cursor: "pointer",
    padding: "4px 8px",
    fontSize: "12px",
    borderRadius: "4px",
  },
};
