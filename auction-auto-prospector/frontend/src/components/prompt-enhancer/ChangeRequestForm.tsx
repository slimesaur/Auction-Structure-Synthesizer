import React, { useState } from "react";

interface Props {
  onSubmit: (changeRequest: string) => void;
  isLoading: boolean;
}

export function ChangeRequestForm({ onSubmit, isLoading }: Props) {
  const [changeRequest, setChangeRequest] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (changeRequest.trim().length >= 10) {
      onSubmit(changeRequest.trim());
    }
  };

  const isValid = changeRequest.trim().length >= 10;

  return (
    <form onSubmit={handleSubmit} style={styles.container}>
      <div style={styles.header}>
        <h3 style={styles.title}>Solicitar Melhorias</h3>
        <p style={styles.description}>
          Descreva as mudancas que deseja fazer no prompt. A IA ira gerar sugestoes baseadas no seu pedido.
        </p>
      </div>

      <div style={styles.inputContainer}>
        <textarea
          value={changeRequest}
          onChange={(e) => setChangeRequest(e.target.value)}
          placeholder="Ex: Adicione uma regra para extrair o numero de matricula do imovel quando disponivel no edital..."
          style={styles.textarea}
          rows={4}
          disabled={isLoading}
          maxLength={2000}
        />
        <div style={styles.charCount}>
          {changeRequest.length}/2000 caracteres
          {changeRequest.length > 0 && changeRequest.length < 10 && (
            <span style={styles.minChars}> (minimo 10)</span>
          )}
        </div>
      </div>

      <button
        type="submit"
        style={{
          ...styles.submitButton,
          ...(!isValid || isLoading ? styles.submitButtonDisabled : {}),
        }}
        disabled={!isValid || isLoading}
      >
        {isLoading ? "Gerando..." : "Gerar Sugestoes"}
      </button>
    </form>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: "24px",
  },
  header: {
    marginBottom: "16px",
  },
  title: {
    fontSize: "16px",
    fontWeight: "600",
    color: "#333",
    marginBottom: "8px",
  },
  description: {
    fontSize: "14px",
    color: "#666",
    lineHeight: "1.5",
  },
  inputContainer: {
    marginBottom: "16px",
  },
  textarea: {
    width: "100%",
    padding: "12px 16px",
    fontSize: "14px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    resize: "vertical",
    minHeight: "100px",
    fontFamily: "inherit",
    outline: "none",
  },
  charCount: {
    fontSize: "12px",
    color: "#888",
    textAlign: "right",
    marginTop: "4px",
  },
  minChars: {
    color: "#e74c3c",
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
  },
  submitButtonDisabled: {
    backgroundColor: "#aaa",
    cursor: "not-allowed",
  },
};
