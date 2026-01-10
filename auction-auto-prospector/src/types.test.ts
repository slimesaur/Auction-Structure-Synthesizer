import { describe, it, expect } from "vitest";
import { AuctionDataSchema, TipoLeilao, TipoImovel } from "./types";

describe("AuctionDataSchema", () => {
  describe("tipo_leilao", () => {
    it("should accept 'Judicial'", () => {
      const result = TipoLeilao.safeParse("Judicial");
      expect(result.success).toBe(true);
    });

    it("should accept 'Extrajudicial'", () => {
      const result = TipoLeilao.safeParse("Extrajudicial");
      expect(result.success).toBe(true);
    });

    it("should reject invalid values", () => {
      const result = TipoLeilao.safeParse("judicial");
      expect(result.success).toBe(false);
    });

    it("should reject 'extra judicial' (old format)", () => {
      const result = TipoLeilao.safeParse("extra judicial");
      expect(result.success).toBe(false);
    });
  });

  describe("tipo_imovel", () => {
    it("should accept all valid types", () => {
      const validTypes = [
        "Apartamento",
        "Casa",
        "Terreno",
        "Comercial",
        "Casa em Condominio",
        "Galpao Industrial",
        "Outros",
      ];

      validTypes.forEach((type) => {
        const result = TipoImovel.safeParse(type);
        expect(result.success).toBe(true);
      });
    });

    it("should reject invalid types", () => {
      const result = TipoImovel.safeParse("apartamento");
      expect(result.success).toBe(false);
    });
  });

  describe("full schema validation", () => {
    it("should validate a complete valid record", () => {
      const validData = {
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
      };

      const result = AuctionDataSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it("should accept null for optional fields", () => {
      const validData = {
        tipo_leilao: "Extrajudicial",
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
      };

      const result = AuctionDataSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it("should reject invalid date format", () => {
      const invalidData = {
        tipo_leilao: "Judicial",
        endereco: null,
        complemento_endereco: null,
        bairro: null,
        uf: null,
        cidade: null,
        tipo_imovel: null,
        leiloeiro: null,
        data_primeiro_leilao: "2024-03-15", // Wrong format
        data_segundo_leilao: null,
        valor_avaliacao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
      };

      const result = AuctionDataSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it("should reject UF with wrong length", () => {
      const invalidData = {
        tipo_leilao: "Judicial",
        endereco: null,
        complemento_endereco: null,
        bairro: null,
        uf: "PRA", // Should be 2 characters
        cidade: null,
        tipo_imovel: null,
        leiloeiro: null,
        data_primeiro_leilao: null,
        data_segundo_leilao: null,
        valor_avaliacao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
      };

      const result = AuctionDataSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it("should accept valid date format DD/MM/YYYY", () => {
      const validData = {
        tipo_leilao: "Judicial",
        endereco: null,
        complemento_endereco: null,
        bairro: null,
        uf: null,
        cidade: null,
        tipo_imovel: null,
        leiloeiro: null,
        data_primeiro_leilao: "01/01/2024",
        data_segundo_leilao: "31/12/2024",
        valor_avaliacao: null,
        valor_primeiro_leilao: null,
        valor_segundo_leilao: null,
      };

      const result = AuctionDataSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe("endereco format", () => {
    it("should accept address with CEP", () => {
      const validData = {
        tipo_leilao: "Judicial",
        endereco: "RUA PAULO SETUBAL, 5081 - 81.750-190",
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
      };

      const result = AuctionDataSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it("should accept address without CEP", () => {
      const validData = {
        tipo_leilao: "Judicial",
        endereco: "RUA PAULO SETUBAL, 5081",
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
      };

      const result = AuctionDataSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  describe("currency format", () => {
    it("should accept Brazilian currency format", () => {
      const validData = {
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
        valor_avaliacao: "R$ 1.000.000,00",
        valor_primeiro_leilao: "R$ 1.000.000,00",
        valor_segundo_leilao: "R$ 500.000,00",
      };

      const result = AuctionDataSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });
});
