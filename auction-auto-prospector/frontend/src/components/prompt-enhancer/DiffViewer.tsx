import React from "react";
import type { DiffLine } from "../../types/prompt-enhancer";

interface Props {
  diffLines: DiffLine[];
}

export function DiffViewer({ diffLines }: Props) {
  const getLineStyle = (type: DiffLine["type"]): React.CSSProperties => {
    switch (type) {
      case "added":
        return { backgroundColor: "#e8f5e9", color: "#2e7d32" };
      case "removed":
        return { backgroundColor: "#ffeef0", color: "#c62828" };
      default:
        return { backgroundColor: "#f9f9f9", color: "#666" };
    }
  };

  const getPrefix = (type: DiffLine["type"]): string => {
    switch (type) {
      case "added":
        return "+";
      case "removed":
        return "-";
      default:
        return " ";
    }
  };

  return (
    <div style={styles.container}>
      {diffLines.map((line, index) => (
        <div key={index} style={{ ...styles.line, ...getLineStyle(line.type) }}>
          <span style={styles.lineNumber}>
            {line.lineNumber || line.newLineNumber || ""}
          </span>
          <span style={styles.prefix}>{getPrefix(line.type)}</span>
          <span style={styles.content}>{line.content || " "}</span>
        </div>
      ))}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily: "monospace",
    fontSize: "12px",
    lineHeight: "1.5",
  },
  line: {
    display: "flex",
    padding: "2px 0",
  },
  lineNumber: {
    width: "40px",
    textAlign: "right",
    paddingRight: "8px",
    color: "#888",
    userSelect: "none",
    flexShrink: 0,
  },
  prefix: {
    width: "16px",
    textAlign: "center",
    fontWeight: "bold",
    flexShrink: 0,
  },
  content: {
    flex: 1,
    paddingLeft: "8px",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
};
