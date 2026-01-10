import React, { useState, useEffect, useCallback } from "react";
import { FileUploader } from "./components/FileUploader";
import { createJob, uploadFile, startJob, getJobStatus, getDownloadUrl } from "./services/api";

type AppState = "form" | "uploading" | "processing" | "completed" | "failed";

interface CsvData {
  headers: string[];
  rows: string[][];
}

function App() {
  const [state, setState] = useState<AppState>("form");
  const [files, setFiles] = useState<File[]>([]);
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [jobId, setJobId] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [csvData, setCsvData] = useState<CsvData | null>(null);

  const parseCsv = (csvText: string): CsvData => {
    const lines = csvText.trim().split("\n");
    const headers = lines[0].split(",").map((h) => h.replace(/^"|"$/g, "").trim());
    const rows = lines.slice(1).map((line) => {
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

  const pollStatus = useCallback(async () => {
    if (!jobId || !apiKey) return;
    try {
      const status = await getJobStatus(jobId, apiKey);
      if (status.status === "completed") {
        const download = await getDownloadUrl(jobId, apiKey);
        setDownloadUrl(download.downloadUrl);
        try {
          const csvResponse = await fetch(download.downloadUrl);
          const csvText = await csvResponse.text();
          setCsvData(parseCsv(csvText));
        } catch (csvErr) {
          console.error("Error fetching CSV:", csvErr);
        }
        setState("completed");
      } else if (status.status === "failed") {
        setState("failed");
        setError("Processing failed. Please try again.");
      }
    } catch (err) {
      console.error("Error polling status:", err);
    }
  }, [jobId, apiKey]);

  useEffect(() => {
    if (state !== "processing") return;
    const interval = setInterval(pollStatus, 3000);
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
      const fileNames = files.map((f) => f.name);
      const { jobId: newJobId, uploadUrls } = await createJob(fileNames, apiKey);
      setJobId(newJobId);
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const url = uploadUrls[file.name];
        await uploadFile(url, file);
        setUploadProgress({ current: i + 1, total: files.length });
      }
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
    if (downloadUrl) window.open(downloadUrl, "_blank");
  };

  // Completed state
  if (state === "completed") {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.header}>
            <span style={styles.headerTitle}>RESULTADOS</span>
            <span style={styles.badge}>
              {csvData ? `${csvData.rows.length} REGISTROS` : "CONCLUIDO"}
            </span>
          </div>
          <div style={styles.buttonRow}>
            <button style={styles.buttonPrimary} onClick={handleDownload}>
              BAIXAR CSV
            </button>
            <button style={styles.buttonSecondary} onClick={handleReset}>
              NOVA EXTRACAO
            </button>
          </div>
          {csvData && (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {csvData.headers.map((header, i) => (
                      <th key={i} style={styles.th}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvData.rows.map((row, rowIdx) => (
                    <tr key={rowIdx}>
                      {row.map((cell, cellIdx) => (
                        <td key={cellIdx} style={styles.td}>{cell || "-"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Processing state
  if (state === "processing") {
    return (
      <div style={styles.container}>
        <div style={styles.cardSmall}>
          <div style={styles.header}>
            <span style={styles.headerTitle}>PROCESSANDO</span>
          </div>
          <div style={styles.body}>
            <div style={styles.spinner}></div>
            <p style={styles.text}>Analisando {files.length} arquivo(s)...</p>
            <p style={styles.textSmall}>Isso pode levar alguns minutos.</p>
          </div>
        </div>
      </div>
    );
  }

  // Failed state
  if (state === "failed") {
    return (
      <div style={styles.container}>
        <div style={styles.cardSmall}>
          <div style={{ ...styles.header, borderColor: "#000" }}>
            <span style={styles.headerTitle}>ERRO</span>
          </div>
          <div style={styles.body}>
            <p style={styles.text}>{error || "Ocorreu um erro durante o processamento."}</p>
            <button style={styles.buttonPrimary} onClick={handleReset}>
              TENTAR NOVAMENTE
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Form state
  return (
    <div style={styles.container}>
      <div style={styles.cardSmall}>
        <div style={styles.header}>
          <span style={styles.headerTitle}>AUCTION PROSPECTOR</span>
        </div>
        <form onSubmit={handleSubmit} style={styles.body}>
          <div style={styles.field}>
            <label style={styles.label}>CHAVE DE API</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Insira sua chave"
              style={styles.input}
              disabled={state === "uploading"}
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>ARQUIVOS PDF</label>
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
              <span style={styles.textSmall}>
                Enviando {uploadProgress.current}/{uploadProgress.total}
              </span>
            </div>
          )}
          <button
            type="submit"
            style={state === "uploading" ? styles.buttonDisabled : styles.buttonPrimary}
            disabled={state === "uploading"}
          >
            {state === "uploading" ? "ENVIANDO..." : "EXTRAIR DADOS"}
          </button>
        </form>
        <div style={styles.footer}>
          <p>Resultados em formato CSV compativel com Airtable.</p>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: "100%",
    maxWidth: "1000px",
  },
  card: {
    border: "3px solid #000",
    backgroundColor: "#fff",
  },
  cardSmall: {
    border: "3px solid #000",
    backgroundColor: "#fff",
    maxWidth: "480px",
    margin: "0 auto",
  },
  header: {
    padding: "16px 20px",
    borderBottom: "3px solid #000",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#000",
    color: "#fff",
  },
  headerTitle: {
    fontSize: "14px",
    fontWeight: 700,
    letterSpacing: "0.05em",
  },
  badge: {
    fontSize: "12px",
    fontWeight: 700,
    padding: "4px 8px",
    border: "2px solid #fff",
  },
  body: {
    padding: "24px",
  },
  buttonRow: {
    padding: "16px 20px",
    borderBottom: "3px solid #000",
    display: "flex",
    gap: "12px",
  },
  buttonPrimary: {
    padding: "12px 24px",
    fontSize: "14px",
    fontWeight: 700,
    fontFamily: "inherit",
    backgroundColor: "#000",
    color: "#fff",
    border: "3px solid #000",
    cursor: "pointer",
    letterSpacing: "0.05em",
  },
  buttonSecondary: {
    padding: "12px 24px",
    fontSize: "14px",
    fontWeight: 700,
    fontFamily: "inherit",
    backgroundColor: "#fff",
    color: "#000",
    border: "3px solid #000",
    cursor: "pointer",
    letterSpacing: "0.05em",
  },
  buttonDisabled: {
    padding: "12px 24px",
    fontSize: "14px",
    fontWeight: 700,
    fontFamily: "inherit",
    backgroundColor: "#ccc",
    color: "#666",
    border: "3px solid #ccc",
    cursor: "not-allowed",
    letterSpacing: "0.05em",
  },
  tableWrapper: {
    overflowX: "auto",
    maxHeight: "500px",
    overflowY: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "12px",
  },
  th: {
    padding: "12px 16px",
    textAlign: "left",
    backgroundColor: "#f5f5f5",
    fontWeight: 700,
    borderBottom: "2px solid #000",
    whiteSpace: "nowrap",
    position: "sticky",
    top: 0,
  },
  td: {
    padding: "10px 16px",
    borderBottom: "1px solid #ddd",
    maxWidth: "200px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  field: {
    marginBottom: "20px",
  },
  label: {
    display: "block",
    fontSize: "12px",
    fontWeight: 700,
    marginBottom: "8px",
    letterSpacing: "0.05em",
  },
  input: {
    width: "100%",
    padding: "12px",
    fontSize: "14px",
    fontFamily: "inherit",
    border: "2px solid #000",
    outline: "none",
    backgroundColor: "#fff",
  },
  error: {
    backgroundColor: "#000",
    color: "#fff",
    padding: "12px",
    marginBottom: "20px",
    fontSize: "12px",
    fontWeight: 700,
  },
  progress: {
    marginBottom: "20px",
  },
  progressBar: {
    height: "8px",
    backgroundColor: "#ddd",
    marginBottom: "8px",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#000",
    transition: "width 0.3s ease",
  },
  footer: {
    padding: "16px 24px",
    borderTop: "3px solid #000",
    fontSize: "12px",
    color: "#666",
  },
  text: {
    fontSize: "14px",
    marginBottom: "12px",
  },
  textSmall: {
    fontSize: "12px",
    color: "#666",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "3px solid #ddd",
    borderTopColor: "#000",
    margin: "0 auto 20px",
    animation: "spin 1s linear infinite",
  },
};

export default App;
