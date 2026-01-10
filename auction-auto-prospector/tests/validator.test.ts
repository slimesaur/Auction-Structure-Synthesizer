import { describe, it, expect } from "vitest";
import { parseAndValidate, isValidAuctionData } from "../src/validator.js";

describe("parseAndValidate", () => {
  it("should parse valid JSON with all fields", () => {
    const validJson = JSON.stringify({
      tipo_leilao: "judicial",
      tipo_imovel: "apartamento",
      endereco_completo: "Rua Cidade Gaúcha, 80",
      bairro: "Cidade Industrial",
      cidade: "Curitiba",
      leiloeiro_nome: "João Luiz de Oliveira",
      data_primeiro_leilao: "23/02/2026",
      data_segundo_leilao: "25/02/2026",
      valor_primeiro_leilao: 155000.0,
      valor_segundo_leilao: 77500.0,
      valor_avaliacao: 155000.0,
    });

    const result = parseAndValidate(validJson);

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.data?.tipo_leilao).toBe("judicial");
    expect(result.data?.tipo_imovel).toBe("apartamento");
    expect(result.data?.cidade).toBe("Curitiba");
  });

  it("should parse valid JSON with null fields", () => {
    const validJson = JSON.stringify({
      tipo_leilao: "extra judicial",
      tipo_imovel: "terreno",
      endereco_completo: null,
      bairro: null,
      cidade: "São Paulo",
      leiloeiro_nome: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
      valor_avaliacao: 500000.0,
    });

    const result = parseAndValidate(validJson);

    expect(result.success).toBe(true);
    expect(result.data?.endereco_completo).toBeNull();
    expect(result.data?.valor_avaliacao).toBe(500000.0);
  });

  it("should handle markdown code blocks", () => {
    const jsonWithMarkdown = `\`\`\`json
{
  "tipo_leilao": "judicial",
  "tipo_imovel": "casa",
  "endereco_completo": "Rua Test, 123",
  "bairro": "Centro",
  "cidade": "Rio de Janeiro",
  "leiloeiro_nome": "Test",
  "data_primeiro_leilao": "01/01/2026",
  "data_segundo_leilao": "02/01/2026",
  "valor_primeiro_leilao": 100000,
  "valor_segundo_leilao": 50000,
  "valor_avaliacao": 100000
}
\`\`\``;

    const result = parseAndValidate(jsonWithMarkdown);

    expect(result.success).toBe(true);
    expect(result.data?.cidade).toBe("Rio de Janeiro");
  });

  it("should reject invalid tipo_leilao enum value", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "invalid_type",
      tipo_imovel: "apartamento",
      endereco_completo: null,
      bairro: null,
      cidade: null,
      leiloeiro_nome: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
      valor_avaliacao: null,
    });

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("tipo_leilao");
  });

  it("should reject invalid tipo_imovel enum value", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "judicial",
      tipo_imovel: "fazenda",
      endereco_completo: null,
      bairro: null,
      cidade: null,
      leiloeiro_nome: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
      valor_avaliacao: null,
    });

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("tipo_imovel");
  });

  it("should reject invalid date format", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "judicial",
      tipo_imovel: "apartamento",
      endereco_completo: null,
      bairro: null,
      cidade: null,
      leiloeiro_nome: null,
      data_primeiro_leilao: "2026-02-23",
      data_segundo_leilao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
      valor_avaliacao: null,
    });

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("data_primeiro_leilao");
  });

  it("should reject invalid JSON syntax", () => {
    const invalidJson = "{ invalid json }";

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid JSON");
  });

  it("should reject missing required fields", () => {
    const incompleteJson = JSON.stringify({
      tipo_leilao: "judicial",
    });

    const result = parseAndValidate(incompleteJson);

    expect(result.success).toBe(false);
  });

  it("should accept all valid tipo_leilao values", () => {
    const tiposLeilao = ["judicial", "extra judicial"];

    for (const tipo of tiposLeilao) {
      const json = JSON.stringify({
        tipo_leilao: tipo,
        tipo_imovel: "apartamento",
        endereco_completo: null,
        bairro: null,
        cidade: null,
        leiloeiro_nome: null,
        data_primeiro_leilao: null,
        data_segundo_leilao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
        valor_avaliacao: null,
      });

      const result = parseAndValidate(json);
      expect(result.success).toBe(true);
      expect(result.data?.tipo_leilao).toBe(tipo);
    }
  });

  it("should accept all valid tipo_imovel values", () => {
    const tiposImovel = ["apartamento", "casa", "comercial", "terreno"];

    for (const tipo of tiposImovel) {
      const json = JSON.stringify({
        tipo_leilao: "judicial",
        tipo_imovel: tipo,
        endereco_completo: null,
        bairro: null,
        cidade: null,
        leiloeiro_nome: null,
        data_primeiro_leilao: null,
        data_segundo_leilao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
        valor_avaliacao: null,
      });

      const result = parseAndValidate(json);
      expect(result.success).toBe(true);
      expect(result.data?.tipo_imovel).toBe(tipo);
    }
  });
});

describe("isValidAuctionData", () => {
  it("should return true for valid data", () => {
    const validData = {
      tipo_leilao: "judicial",
      tipo_imovel: "apartamento",
      endereco_completo: "Test",
      bairro: "Test",
      cidade: "Test",
      leiloeiro_nome: "Test",
      data_primeiro_leilao: "01/01/2026",
      data_segundo_leilao: "02/01/2026",
      valor_primeiro_leilao: 100000,
      valor_segundo_leilao: 50000,
      valor_avaliacao: 100000,
    };

    expect(isValidAuctionData(validData)).toBe(true);
  });

  it("should return false for invalid data", () => {
    const invalidData = {
      tipo_leilao: "invalid",
      tipo_imovel: "apartamento",
    };

    expect(isValidAuctionData(invalidData)).toBe(false);
  });
});
