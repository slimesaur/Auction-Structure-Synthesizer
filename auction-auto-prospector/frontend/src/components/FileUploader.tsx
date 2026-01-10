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
    border: "2px solid #000",
    padding: "40px 20px",
    textAlign: "center",
    cursor: "pointer",
    backgroundColor: "#fff",
  },
  dropzoneActive: {
    backgroundColor: "#f5f5f5",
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
    width: "40px",
    height: "40px",
    color: "#000",
  },
  dropzoneText: {
    fontSize: "12px",
    fontWeight: 700,
    color: "#000",
    letterSpacing: "0.05em",
  },
  dropzoneHint: {
    fontSize: "11px",
    color: "#666",
  },
  fileList: {
    marginTop: "16px",
    border: "2px solid #000",
  },
  fileListTitle: {
    fontSize: "12px",
    fontWeight: 700,
    color: "#000",
    padding: "12px",
    borderBottom: "2px solid #000",
    backgroundColor: "#f5f5f5",
    letterSpacing: "0.05em",
    margin: 0,
  },
  fileItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "10px 12px",
    backgroundColor: "#fff",
    borderBottom: "1px solid #ddd",
  },
  pdfIcon: {
    width: "18px",
    height: "18px",
    color: "#000",
    flexShrink: 0,
  },
  fileName: {
    flex: 1,
    fontSize: "12px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  removeButton: {
    background: "#000",
    border: "none",
    color: "#fff",
    cursor: "pointer",
    padding: "4px 8px",
    fontSize: "11px",
    fontWeight: 700,
    fontFamily: "inherit",
  },
};
