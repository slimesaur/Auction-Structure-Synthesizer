import { describe, it, expect } from "vitest";
import { parseAndValidate, isValidAuctionData } from "../src/validator.js";

describe("parseAndValidate", () => {
  it("should parse valid JSON with all fields", () => {
    const validJson = JSON.stringify({
      tipo_leilao: "Judicial",
      endereco: "RUA CIDADE GAUCHA, 80 - 81.000-000",
      complemento_endereco: "Apartamento 101",
      bairro: "Cidade Industrial",
      uf: "PR",
      cidade: "Curitiba",
      tipo_imovel: "Apartamento",
      leiloeiro: "JOAO LUIZ DE OLIVEIRA",
      data_primeiro_leilao: "23/02/2026",
      data_segundo_leilao: "25/02/2026",
      valor_avaliacao: "R$ 155.000,00",
      valor_primeiro_leilao: "R$ 155.000,00",
      valor_segundo_leilao: "R$ 77.500,00",
    });

    const result = parseAndValidate(validJson);

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.data?.tipo_leilao).toBe("Judicial");
    expect(result.data?.tipo_imovel).toBe("Apartamento");
    expect(result.data?.cidade).toBe("Curitiba");
    expect(result.data?.uf).toBe("PR");
  });

  it("should parse valid JSON with null fields", () => {
    const validJson = JSON.stringify({
      tipo_leilao: "Extrajudicial",
      endereco: null,
      complemento_endereco: null,
      bairro: null,
      uf: null,
      cidade: "Sao Paulo",
      tipo_imovel: "Terreno",
      leiloeiro: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_avaliacao: "R$ 500.000,00",
      valor_primeiro_leilao: "R$ 500.000,00",
      valor_segundo_leilao: null,
    });

    const result = parseAndValidate(validJson);

    expect(result.success).toBe(true);
    expect(result.data?.endereco).toBeNull();
    expect(result.data?.valor_avaliacao).toBe("R$ 500.000,00");
  });

  it("should handle markdown code blocks", () => {
    const jsonWithMarkdown = `\`\`\`json
{
  "tipo_leilao": "Judicial",
  "endereco": "RUA TEST, 123",
  "complemento_endereco": null,
  "bairro": "Centro",
  "uf": "RJ",
  "cidade": "Rio de Janeiro",
  "tipo_imovel": "Casa",
  "leiloeiro": "LEILOEIRO TEST",
  "data_primeiro_leilao": "01/01/2026",
  "data_segundo_leilao": "02/01/2026",
  "valor_avaliacao": "R$ 100.000,00",
  "valor_primeiro_leilao": "R$ 100.000,00",
  "valor_segundo_leilao": "R$ 50.000,00"
}
\`\`\``;

    const result = parseAndValidate(jsonWithMarkdown);

    expect(result.success).toBe(true);
    expect(result.data?.cidade).toBe("Rio de Janeiro");
  });

  it("should reject invalid tipo_leilao enum value", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "invalid_type",
      endereco: null,
      complemento_endereco: null,
      bairro: null,
      uf: null,
      cidade: null,
      tipo_imovel: null,
      leiloeiro: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_avaliacao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
    });

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("tipo_leilao");
  });

  it("should reject invalid tipo_imovel enum value", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "Judicial",
      endereco: null,
      complemento_endereco: null,
      bairro: null,
      uf: null,
      cidade: null,
      tipo_imovel: "fazenda", // invalid
      leiloeiro: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_avaliacao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
    });

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("tipo_imovel");
  });

  it("should reject invalid date format", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "Judicial",
      endereco: null,
      complemento_endereco: null,
      bairro: null,
      uf: null,
      cidade: null,
      tipo_imovel: null,
      leiloeiro: null,
      data_primeiro_leilao: "2026-02-23", // ISO format - invalid
      data_segundo_leilao: null,
      valor_avaliacao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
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
      tipo_leilao: "Judicial",
    });

    const result = parseAndValidate(incompleteJson);

    expect(result.success).toBe(false);
  });

  it("should accept all valid tipo_leilao values", () => {
    const tiposLeilao = ["Judicial", "Extrajudicial"];

    for (const tipo of tiposLeilao) {
      const json = JSON.stringify({
        tipo_leilao: tipo,
        endereco: null,
        complemento_endereco: null,
        bairro: null,
        uf: null,
        cidade: null,
        tipo_imovel: null,
        leiloeiro: null,
        data_primeiro_leilao: null,
        data_segundo_leilao: null,
        valor_avaliacao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
      });

      const result = parseAndValidate(json);
      expect(result.success).toBe(true);
      expect(result.data?.tipo_leilao).toBe(tipo);
    }
  });

  it("should accept all valid tipo_imovel values", () => {
    const tiposImovel = [
      "Apartamento",
      "Casa",
      "Terreno",
      "Comercial",
      "Casa em Condominio",
      "Galpao Industrial",
      "Outros",
    ];

    for (const tipo of tiposImovel) {
      const json = JSON.stringify({
        tipo_leilao: "Judicial",
        endereco: null,
        complemento_endereco: null,
        bairro: null,
        uf: null,
        cidade: null,
        tipo_imovel: tipo,
        leiloeiro: null,
        data_primeiro_leilao: null,
        data_segundo_leilao: null,
        valor_avaliacao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
      });

      const result = parseAndValidate(json);
      expect(result.success).toBe(true);
      expect(result.data?.tipo_imovel).toBe(tipo);
    }
  });

  it("should reject invalid UF length", () => {
    const invalidJson = JSON.stringify({
      tipo_leilao: "Judicial",
      endereco: null,
      complemento_endereco: null,
      bairro: null,
      uf: "ABC", // Should be 2 characters
      cidade: null,
      tipo_imovel: null,
      leiloeiro: null,
      data_primeiro_leilao: null,
      data_segundo_leilao: null,
      valor_avaliacao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
    });

    const result = parseAndValidate(invalidJson);

    expect(result.success).toBe(false);
    expect(result.error).toContain("uf");
  });
});

describe("isValidAuctionData", () => {
  it("should return true for valid data", () => {
    const validData = {
      tipo_leilao: "Judicial",
      endereco: "RUA TEST, 123",
      complemento_endereco: null,
      bairro: "Test",
      uf: "SP",
      cidade: "Test",
      tipo_imovel: "Apartamento",
      leiloeiro: "TEST LEILOEIRO",
      data_primeiro_leilao: "01/01/2026",
      data_segundo_leilao: "02/01/2026",
      valor_avaliacao: "R$ 100.000,00",
      valor_primeiro_leilao: "R$ 100.000,00",
      valor_segundo_leilao: "R$ 50.000,00",
    };

    expect(isValidAuctionData(validData)).toBe(true);
  });

  it("should return false for invalid data", () => {
    const invalidData = {
      tipo_leilao: "invalid",
      endereco: "RUA TEST, 123",
    };

    expect(isValidAuctionData(invalidData)).toBe(false);
  });
});
