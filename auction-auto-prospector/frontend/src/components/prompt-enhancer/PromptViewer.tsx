import React from "react";

interface Props {
  content: string;
}

export function PromptViewer({ content }: Props) {
  const lines = content.split("\n");

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Prompt Atual</h3>
        <span style={styles.lineCount}>{lines.length} linhas</span>
      </div>
      <div style={styles.codeContainer}>
        <div style={styles.lineNumbers}>
          {lines.map((_, i) => (
            <div key={i} style={styles.lineNumber}>
              {i + 1}
            </div>
          ))}
        </div>
        <pre style={styles.code}>{content}</pre>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    borderBottom: "1px solid #eee",
  },
  header: {
    padding: "16px 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
    borderBottom: "1px solid #eee",
  },
  title: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#333",
    margin: 0,
  },
  lineCount: {
    fontSize: "12px",
    color: "#888",
  },
  codeContainer: {
    display: "flex",
    maxHeight: "400px",
    overflow: "auto",
    backgroundColor: "#1e1e1e",
  },
  lineNumbers: {
    padding: "16px 12px",
    backgroundColor: "#252526",
    textAlign: "right",
    userSelect: "none",
    flexShrink: 0,
  },
  lineNumber: {
    fontSize: "12px",
    fontFamily: "monospace",
    color: "#858585",
    lineHeight: "1.5",
  },
  code: {
    flex: 1,
    margin: 0,
    padding: "16px",
    fontSize: "12px",
    fontFamily: "monospace",
    color: "#d4d4d4",
    lineHeight: "1.5",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
};
