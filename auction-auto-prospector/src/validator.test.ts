import { describe, it, expect } from "vitest";
import { parseAndValidate, isValidAuctionData } from "./validator";

describe("parseAndValidate", () => {
  it("should parse valid JSON and validate against schema", () => {
    const validJson = JSON.stringify({
      tipo_leilao: "Judicial",
      endereco: "RUA PAULO SETUBAL, 5081 - 81.750-190",
      complemento_endereco: "sobrado 16",
      bairro: "Boqueirao",
      uf: "PR",
      cidade: "Curitiba",
      tipo_imovel: "Casa",
      leiloeiro: "JOAO SILVA",
      data_primeiro_leilao: "15/03/2024",
      data_segundo_leilao: "22/03/2024",
      valor_avaliacao: "R$ 500.000,00",
      valor_primeiro_leilao: "R$ 500.000,00",
      valor_segundo_leilao: "R$ 250.000,00",
    });

    const result = parseAndValidate(validJson);
    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.data?.tipo_leilao).toBe("Judicial");
    expect(result.data?.endereco).toBe("RUA PAULO SETUBAL, 5081 - 81.750-190");
    expect(result.data?.complemento_endereco).toBe("sobrado 16");
  });

  it("should handle JSON with markdown code blocks", () => {
    const jsonWithMarkdown = `\`\`\`json
{
  "tipo_leilao": "Extrajudicial",
  "endereco": "AVENIDA BRASIL, 1000",
  "complemento_endereco": "Apartamento 101",
  "bairro": "Centro",
  "uf": "SP",
  "cidade": "Sao Paulo",
  "tipo_imovel": "Apartamento",
  "leiloeiro": "MARIA SANTOS",
  "data_primeiro_leilao": "01/04/2024",
  "data_segundo_leilao": null,
  "valor_avaliacao": "R$ 800.000,00",
  "valor_primeiro_leilao": "R$ 800.000,00",
  "valor_segundo_leilao": null
}
\`\`\``;

    const result = parseAndValidate(jsonWithMarkdown);
    expect(result.success).toBe(true);
    expect(result.data?.tipo_leilao).toBe("Extrajudicial");
    expect(result.data?.tipo_imovel).toBe("Apartamento");
  });

  it("should return error for invalid JSON", () => {
    const invalidJson = "{ invalid json }";

    const result = parseAndValidate(invalidJson);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Invalid JSON");
  });

  it("should return error for invalid tipo_leilao", () => {
    const invalidData = JSON.stringify({
      tipo_leilao: "judicial", // lowercase - invalid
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

    const result = parseAndValidate(invalidData);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Validation failed");
  });

  it("should return error for invalid date format", () => {
    const invalidData = JSON.stringify({
      tipo_leilao: "Judicial",
      endereco: null,
      complemento_endereco: null,
      bairro: null,
      uf: null,
      cidade: null,
      tipo_imovel: null,
      leiloeiro: null,
      data_primeiro_leilao: "2024-03-15", // ISO format - invalid
      data_segundo_leilao: null,
      valor_avaliacao: null,
      valor_primeiro_leilao: null,
      valor_segundo_leilao: null,
    });

    const result = parseAndValidate(invalidData);
    expect(result.success).toBe(false);
    expect(result.error).toContain("DD/MM/YYYY");
  });

  it("should accept all null optional fields", () => {
    const minimalData = JSON.stringify({
      tipo_leilao: "Judicial",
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

    const result = parseAndValidate(minimalData);
    expect(result.success).toBe(true);
  });

  it("should validate all tipo_imovel options", () => {
    const tipoImovelOptions = [
      "Apartamento",
      "Casa",
      "Terreno",
      "Comercial",
      "Casa em Condominio",
      "Galpao Industrial",
      "Outros",
    ];

    tipoImovelOptions.forEach((tipo) => {
      const data = JSON.stringify({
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

      const result = parseAndValidate(data);
      expect(result.success).toBe(true);
      expect(result.data?.tipo_imovel).toBe(tipo);
    });
  });

  it("should reject invalid UF length", () => {
    const invalidData = JSON.stringify({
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

    const result = parseAndValidate(invalidData);
    expect(result.success).toBe(false);
  });
});

describe("isValidAuctionData", () => {
  it("should return true for valid data", () => {
    const validData = {
      tipo_leilao: "Judicial",
      endereco: "RUA TESTE, 123",
      complemento_endereco: null,
      bairro: null,
      uf: "SP",
      cidade: null,
      tipo_imovel: "Casa",
      leiloeiro: "LEILOEIRO TESTE",
      data_primeiro_leilao: "01/01/2024",
      data_segundo_leilao: null,
      valor_avaliacao: "R$ 100.000,00",
      valor_primeiro_leilao: "R$ 100.000,00",
      valor_segundo_leilao: null,
    };

    expect(isValidAuctionData(validData)).toBe(true);
  });

  it("should return false for invalid data", () => {
    const invalidData = {
      tipo_leilao: "invalid",
      endereco: "RUA TESTE, 123",
    };

    expect(isValidAuctionData(invalidData)).toBe(false);
  });
});
