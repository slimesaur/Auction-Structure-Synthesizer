import { z } from "zod";

export const TipoLeilao = z.enum(["judicial", "extra judicial"]);
export type TipoLeilao = z.infer<typeof TipoLeilao>;

export const TipoImovel = z.enum(["apartamento", "casa", "comercial", "terreno"]);
export type TipoImovel = z.infer<typeof TipoImovel>;

const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;

export const AuctionDataSchema = z.object({
  tipo_leilao: TipoLeilao,
  tipo_imovel: TipoImovel,
  endereco_completo: z.string().nullable(),
  bairro: z.string().nullable(),
  cidade: z.string().nullable(),
  leiloeiro_nome: z.string().nullable(),
  data_primeiro_leilao: z
    .string()
    .regex(dateRegex, "Data deve estar no formato DD/MM/YYYY")
    .nullable(),
  data_segundo_leilao: z
    .string()
    .regex(dateRegex, "Data deve estar no formato DD/MM/YYYY")
    .nullable(),
  valor_primeiro_leilao: z.number().nullable(),
  valor_segundo_leilao: z.number().nullable(),
  valor_avaliacao: z.number().nullable(),
});

export type AuctionData = z.infer<typeof AuctionDataSchema>;

export interface PDFFile {
  filename: string;
  filepath: string;
  text: string;
}

export interface ExtractionResult {
  filename: string;
  data: AuctionData | null;
  error?: string;
}
