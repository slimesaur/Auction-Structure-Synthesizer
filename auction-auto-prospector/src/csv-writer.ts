import { createObjectCsvWriter } from "csv-writer";
import type { ExtractionResult } from "./types.js";

const CSV_HEADERS = [
  { id: "arquivo", title: "ARQUIVO" },
  { id: "tipo_leilao", title: "TIPO DO LEILAO" },
  { id: "tipo_imovel", title: "TIPO DO IMOVEL" },
  { id: "endereco_completo", title: "ENDERECO COMPLETO" },
  { id: "bairro", title: "BAIRRO" },
  { id: "cidade", title: "CIDADE" },
  { id: "leiloeiro_nome", title: "LEILOEIRO (NOME)" },
  { id: "data_primeiro_leilao", title: "DATA DO PRIMEIRO LEILAO" },
  { id: "data_segundo_leilao", title: "DATA DO SEGUNDO LEILAO" },
  { id: "valor_primeiro_leilao", title: "VALOR DO PRIMEIRO LEILAO" },
  { id: "valor_segundo_leilao", title: "VALOR DO SEGUNDO LEILAO" },
  { id: "valor_avaliacao", title: "VALOR DE AVALIACAO" },
  { id: "erro", title: "ERRO" },
];

interface CSVRecord {
  arquivo: string;
  tipo_leilao: string;
  tipo_imovel: string;
  endereco_completo: string;
  bairro: string;
  cidade: string;
  leiloeiro_nome: string;
  data_primeiro_leilao: string;
  data_segundo_leilao: string;
  valor_primeiro_leilao: string;
  valor_segundo_leilao: string;
  valor_avaliacao: string;
  erro: string;
}

function formatCurrency(value: number | null): string {
  if (value === null) return "";
  return value.toFixed(2);
}

function resultToRecord(result: ExtractionResult): CSVRecord {
  const { filename, data, error } = result;

  if (!data) {
    return {
      arquivo: filename,
      tipo_leilao: "",
      tipo_imovel: "",
      endereco_completo: "",
      bairro: "",
      cidade: "",
      leiloeiro_nome: "",
      data_primeiro_leilao: "",
      data_segundo_leilao: "",
      valor_primeiro_leilao: "",
      valor_segundo_leilao: "",
      valor_avaliacao: "",
      erro: error || "Extraction failed",
    };
  }

  return {
    arquivo: filename,
    tipo_leilao: data.tipo_leilao,
    tipo_imovel: data.tipo_imovel,
    endereco_completo: data.endereco_completo || "",
    bairro: data.bairro || "",
    cidade: data.cidade || "",
    leiloeiro_nome: data.leiloeiro_nome || "",
    data_primeiro_leilao: data.data_primeiro_leilao || "",
    data_segundo_leilao: data.data_segundo_leilao || "",
    valor_primeiro_leilao: formatCurrency(data.valor_primeiro_leilao),
    valor_segundo_leilao: formatCurrency(data.valor_segundo_leilao),
    valor_avaliacao: formatCurrency(data.valor_avaliacao),
    erro: "",
  };
}

export async function writeResultsToCSV(
  results: ExtractionResult[],
  outputPath: string
): Promise<void> {
  const csvWriter = createObjectCsvWriter({
    path: outputPath,
    header: CSV_HEADERS,
  });

  const records = results.map(resultToRecord);
  await csvWriter.writeRecords(records);
}
