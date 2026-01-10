import { z } from "zod";

// Zod schemas for validation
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

// Lambda-specific types
export interface PDFProcessorInput {
  jobId: string;
  bucket: string;
  key: string;
  filename: string;
}

export interface PDFProcessorOutput {
  filename: string;
  data: AuctionData | null;
  error?: string;
}

export interface JobMetadata {
  jobId: string;
  email?: string; // Optional, not used in simplified flow
  files: string[];
  status: "pending" | "processing" | "completed" | "failed";
  createdAt: string;
  completedAt?: string;
  executionArn?: string;
  results?: PDFProcessorOutput[];
}

export interface CSVGeneratorInput {
  jobId: string;
  bucket: string;
  results: PDFProcessorOutput[];
}

export interface CSVGeneratorOutput {
  csvKey: string;
  downloadUrl: string;
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
}

export interface ExtractionResult {
  filename: string;
  data: AuctionData | null;
  error?: string;
}
