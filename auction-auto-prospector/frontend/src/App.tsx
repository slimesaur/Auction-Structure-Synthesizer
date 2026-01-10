import React, { useState, useEffect, useCallback } from "react";
import { FileUploader } from "./components/FileUploader";
import { PromptEnhancer } from "./components/prompt-enhancer";
import { createJob, uploadFile, startJob, getJobStatus, getDownloadUrl } from "./services/api";

type PageView = "extractor" | "promptEnhancer";
type AppState = "form" | "uploading" | "processing" | "completed" | "failed";

interface CsvData {
  headers: string[];
  rows: string[][];
}

function App() {
  const [pageView, setPageView] = useState<PageView>("extractor");
  const [state, setState] = useState<AppState>("form");
  const [files, setFiles] = useState<File[]>([]);
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [jobId, setJobId] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [csvData, setCsvData] = useState<CsvData | null>(null);

  // Parse CSV string into headers and rows
  const parseCsv = (csvText: string): CsvData => {
    const lines = csvText.trim().split("\n");
    const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim());
    const rows = lines.slice(1).map((line) => {
      // Handle quoted fields with commas inside
      const row: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          row.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      row.push(current.trim());
      return row;
    });
    return { headers, rows };
  };

  // Poll for job status
  const pollStatus = useCallback(async () => {
    if (!jobId || !apiKey) return;

    try {
      const status = await getJobStatus(jobId, apiKey);

      if (status.status === "completed") {
        // Get download URL
        const download = await getDownloadUrl(jobId, apiKey);
        setDownloadUrl(download.downloadUrl);

        // Fetch and parse CSV content
        try {
          const csvResponse = await fetch(download.downloadUrl);
          const csvText = await csvResponse.text();
          const parsed = parseCsv(csvText);
          setCsvData(parsed);
        } catch (csvErr) {
          console.error("Error fetching CSV:", csvErr);
        }

        setState("completed");
      } else if (status.status === "failed") {
        setState("failed");
        setError("Processing failed. Please try again.");
      }
      // If still processing, keep polling
    } catch (err) {
      console.error("Error polling status:", err);
    }
  }, [jobId, apiKey]);

  // Set up polling interval
  useEffect(() => {
    if (state !== "processing") return;

    const interval = setInterval(pollStatus, 3000); // Poll every 3 seconds
    return () => clearInterval(interval);
  }, [state, pollStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (files.length === 0) {
      setError("Selecione pelo menos um arquivo PDF");
      return;
    }

    if (!apiKey) {
      setError("Insira a chave de API");
      return;
    }

    try {
      setState("uploading");
      setUploadProgress({ current: 0, total: files.length });

      // Create job and get upload URLs
      const fileNames = files.map((f) => f.name);
      const { jobId: newJobId, uploadUrls } = await createJob(fileNames, apiKey);
      setJobId(newJobId);

      // Upload files
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const url = uploadUrls[file.name];
        await uploadFile(url, file);
        setUploadProgress({ current: i + 1, total: files.length });
      }

      // Start processing
      await startJob(newJobId, apiKey);
      setState("processing");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao processar arquivos");
      setState("form");
    }
  };

  const handleReset = () => {
    setState("form");
    setFiles([]);
    setError(null);
    setUploadProgress({ current: 0, total: 0 });
    setJobId(null);
    setDownloadUrl(null);
    setCsvData(null);
  };

  const handleDownload = () => {
    if (downloadUrl) {
      window.open(downloadUrl, "_blank");
    }
  };

  // Navigation component
  const renderNavigation = () => (
    <div style={styles.nav}>
      <button
        style={{
          ...styles.navButton,
          ...(pageView === "extractor" ? styles.navButtonActive : {}),
        }}
        onClick={() => setPageView("extractor")}
      >
        Extrator
      </button>
      <button
        style={{
          ...styles.navButton,
          ...(pageView === "promptEnhancer" ? styles.navButtonActive : {}),
        }}
        onClick={() => setPageView("promptEnhancer")}
      >
        Prompt Enhancer
      </button>
    </div>
  );

  // Prompt Enhancer page
  if (pageView === "promptEnhancer") {
    return (
      <div style={styles.pageContainer}>
        {renderNavigation()}
        {!apiKey ? (
          <div style={styles.card}>
            <div style={{ padding: "30px" }}>
              <p style={styles.message}>
                Insira a chave de API para acessar o Prompt Enhancer
              </p>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Chave de API</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Insira sua chave de API"
                  style={styles.input}
                />
              </div>
            </div>
          </div>
        ) : (
          <PromptEnhancer apiKey={apiKey} />
        )}
      </div>
    );
  }

  // Completed state
  if (state === "completed") {
    return (
      <div style={styles.pageContainer}>
        {renderNavigation()}
        <div style={styles.resultsCard}>
          <div style={styles.resultsHeader}>
            <div style={styles.resultsHeaderLeft}>
              <div style={styles.successIcon}>
                <svg
                  style={{ width: "24px", height: "24px", color: "#28a745" }}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div>
                <h2 style={styles.resultsTitle}>Resultados da Extracao</h2>
                <p style={styles.resultsSubtitle}>
                  {csvData ? `${csvData.rows.length} registro(s) extraido(s)` : "Processamento concluido"}
                </p>
              </div>
            </div>
            <div style={styles.resultsActions}>
              <button style={styles.downloadButton} onClick={handleDownload}>
                <svg
                  style={styles.downloadIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Baixar CSV
              </button>
              <button style={styles.newExtractionButton} onClick={handleReset}>
                Nova Extracao
              </button>
            </div>
          </div>

          {csvData && (
            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {csvData.headers.map((header, i) => (
                      <th key={i} style={styles.tableHeader}>
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvData.rows.map((row, rowIdx) => (
                    <tr key={rowIdx} style={rowIdx % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}>
                      {row.map((cell, cellIdx) => (
                        <td key={cellIdx} style={styles.tableCell}>
                          {cell || "-"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!csvData && (
            <div style={styles.noDataMessage}>
              <p>Nao foi possivel carregar os dados. Use o botao acima para baixar o CSV.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Processing state
  if (state === "processing") {
    return (
      <div style={styles.pageContainer}>
        {renderNavigation()}
        <div style={styles.card}>
          <div style={styles.resultContainer}>
            <div style={styles.spinnerContainer}>
              <div style={styles.spinner}></div>
            </div>

            <h2 style={styles.title}>Processando...</h2>

            <p style={styles.message}>
              Seus arquivos estao sendo analisados. Isso pode levar alguns minutos.
            </p>

            <p style={styles.hint}>
              {files.length} arquivo(s) em processamento
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Failed state
  if (state === "failed") {
    return (
      <div style={styles.pageContainer}>
        {renderNavigation()}
        <div style={styles.card}>
          <div style={styles.resultContainer}>
            <div style={{ ...styles.iconContainer, backgroundColor: "#f8d7da" }}>
              <svg
                style={{ ...styles.icon, color: "#dc3545" }}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>

            <h2 style={styles.title}>Erro no processamento</h2>

            <p style={styles.message}>{error || "Ocorreu um erro durante o processamento."}</p>

            <button style={styles.resetButton} onClick={handleReset}>
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Form state (default)
  return (
    <div style={styles.pageContainer}>
      {renderNavigation()}
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>Auction Auto Prospector</h1>
          <p style={styles.subtitle}>
            Extraia dados de editais de leilao de imoveis automaticamente
          </p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Chave de API</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Insira sua chave de API"
              style={styles.input}
              disabled={state === "uploading"}
            />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Arquivos PDF dos editais</label>
            <FileUploader
              files={files}
              onFilesChange={setFiles}
              disabled={state === "uploading"}
            />
          </div>

          {error && <div style={styles.error}>{error}</div>}

          {state === "uploading" && (
            <div style={styles.progress}>
              <div style={styles.progressBar}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${(uploadProgress.current / uploadProgress.total) * 100}%`,
                  }}
                />
              </div>
              <span style={styles.progressText}>
                Enviando arquivo {uploadProgress.current} de {uploadProgress.total}...
              </span>
            </div>
          )}

          <button
            type="submit"
            style={{
              ...styles.submitButton,
              ...(state === "uploading" ? styles.submitButtonDisabled : {}),
            }}
            disabled={state === "uploading"}
          >
            {state === "uploading" ? "Enviando..." : "Extrair Dados"}
          </button>
        </form>

        <div style={styles.footer}>
          <p>Os resultados serao disponibilizados para download em formato CSV.</p>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  pageContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
    maxWidth: "1200px",
    gap: "20px",
  },
  nav: {
    display: "flex",
    gap: "8px",
    padding: "8px",
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
  },
  navButton: {
    padding: "10px 20px",
    border: "none",
    borderRadius: "8px",
    backgroundColor: "transparent",
    color: "#666",
    fontSize: "14px",
    fontWeight: "500",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  navButtonActive: {
    backgroundColor: "#667eea",
    color: "white",
  },
  resultsCard: {
    backgroundColor: "white",
    borderRadius: "16px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
    width: "100%",
    maxWidth: "1100px",
    overflow: "hidden",
  },
  resultsHeader: {
    padding: "20px 24px",
    borderBottom: "1px solid #eee",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
  },
  resultsHeaderLeft: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  successIcon: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    backgroundColor: "#d4edda",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  resultsTitle: {
    fontSize: "18px",
    fontWeight: "600",
    color: "#333",
    margin: 0,
  },
  resultsSubtitle: {
    fontSize: "13px",
    color: "#666",
    margin: "4px 0 0 0",
  },
  resultsActions: {
    display: "flex",
    gap: "12px",
  },
  newExtractionButton: {
    padding: "10px 20px",
    backgroundColor: "transparent",
    color: "#667eea",
    border: "1px solid #667eea",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "500",
    cursor: "pointer",
  },
  tableContainer: {
    overflowX: "auto",
    maxHeight: "500px",
    overflowY: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px",
  },
  tableHeader: {
    padding: "12px 16px",
    textAlign: "left",
    backgroundColor: "#f8f9fa",
    fontWeight: "600",
    color: "#333",
    borderBottom: "2px solid #dee2e6",
    whiteSpace: "nowrap",
    position: "sticky",
    top: 0,
  },
  tableCell: {
    padding: "10px 16px",
    borderBottom: "1px solid #eee",
    color: "#555",
    maxWidth: "300px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  tableRowEven: {
    backgroundColor: "#fff",
  },
  tableRowOdd: {
    backgroundColor: "#f9f9f9",
  },
  noDataMessage: {
    padding: "40px",
    textAlign: "center",
    color: "#666",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "16px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
    width: "100%",
    maxWidth: "500px",
    overflow: "hidden",
  },
  header: {
    padding: "30px 30px 20px",
    textAlign: "center",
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
  form: {
    padding: "30px",
  },
  inputGroup: {
    marginBottom: "20px",
  },
  label: {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    color: "#444",
    marginBottom: "8px",
  },
  input: {
    width: "100%",
    padding: "12px 16px",
    fontSize: "16px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    outline: "none",
    transition: "border-color 0.2s",
  },
  error: {
    backgroundColor: "#f8d7da",
    color: "#721c24",
    padding: "12px 16px",
    borderRadius: "8px",
    marginBottom: "20px",
    fontSize: "14px",
  },
  progress: {
    marginBottom: "20px",
  },
  progressBar: {
    height: "8px",
    backgroundColor: "#eee",
    borderRadius: "4px",
    overflow: "hidden",
    marginBottom: "8px",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#667eea",
    transition: "width 0.3s ease",
  },
  progressText: {
    fontSize: "12px",
    color: "#666",
  },
  submitButton: {
    width: "100%",
    padding: "14px",
    backgroundColor: "#667eea",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  submitButtonDisabled: {
    backgroundColor: "#aaa",
    cursor: "not-allowed",
  },
  footer: {
    padding: "20px 30px",
    backgroundColor: "#f9f9f9",
    textAlign: "center",
    fontSize: "12px",
    color: "#888",
  },
  resultContainer: {
    padding: "40px 30px",
    textAlign: "center",
  },
  iconContainer: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    backgroundColor: "#d4edda",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 24px",
  },
  icon: {
    width: "40px",
    height: "40px",
    color: "#28a745",
  },
  title: {
    fontSize: "24px",
    color: "#333",
    marginBottom: "16px",
  },
  message: {
    fontSize: "16px",
    color: "#555",
    marginBottom: "24px",
  },
  hint: {
    fontSize: "14px",
    color: "#888",
  },
  downloadButton: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "14px 28px",
    backgroundColor: "#28a745",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    marginBottom: "16px",
  },
  downloadIcon: {
    width: "20px",
    height: "20px",
  },
  resetButton: {
    display: "block",
    width: "100%",
    padding: "12px",
    backgroundColor: "transparent",
    color: "#667eea",
    border: "1px solid #667eea",
    borderRadius: "8px",
    fontSize: "14px",
    cursor: "pointer",
  },
  spinnerContainer: {
    width: "80px",
    height: "80px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 24px",
  },
  spinner: {
    width: "50px",
    height: "50px",
    border: "4px solid #eee",
    borderTopColor: "#667eea",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
};

// Add keyframes for spinner
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

export default App;
