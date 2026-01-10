import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import type { CSVGeneratorInput, CSVGeneratorOutput, PDFProcessorOutput } from "../shared/types";

const s3Client = new S3Client({ region: process.env.AWS_REGION || "us-east-1" });

const CSV_HEADERS = [
  "ARQUIVO",
  "TIPO DO LEILAO",
  "TIPO DO IMOVEL",
  "ENDERECO COMPLETO",
  "BAIRRO",
  "CIDADE",
  "LEILOEIRO (NOME)",
  "DATA DO PRIMEIRO LEILAO",
  "DATA DO SEGUNDO LEILAO",
  "VALOR DO PRIMEIRO LEILAO",
  "VALOR DO SEGUNDO LEILAO",
  "VALOR DE AVALIACAO",
  "ERRO",
];

function escapeCSVField(field: string): string {
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

function formatCurrency(value: number | null): string {
  if (value === null) return "";
  return value.toFixed(2);
}

function resultToCSVRow(result: PDFProcessorOutput): string {
  const { filename, data, error } = result;

  const fields = [
    filename,
    data?.tipo_leilao || "",
    data?.tipo_imovel || "",
    data?.endereco_completo || "",
    data?.bairro || "",
    data?.cidade || "",
    data?.leiloeiro_nome || "",
    data?.data_primeiro_leilao || "",
    data?.data_segundo_leilao || "",
    formatCurrency(data?.valor_primeiro_leilao ?? null),
    formatCurrency(data?.valor_segundo_leilao ?? null),
    formatCurrency(data?.valor_avaliacao ?? null),
    data ? "" : error || "Extraction failed",
  ];

  return fields.map(escapeCSVField).join(",");
}

function generateCSV(results: PDFProcessorOutput[]): string {
  const headerRow = CSV_HEADERS.join(",");
  const dataRows = results.map(resultToCSVRow);
  return [headerRow, ...dataRows].join("\n");
}

export const handler = async (event: CSVGeneratorInput): Promise<CSVGeneratorOutput> => {
  console.log("Generating CSV for job:", event.jobId);
  console.log("Results count:", event.results.length);

  const bucket = event.bucket;
  const csvKey = `jobs/${event.jobId}/results.csv`;

  // Generate CSV content
  const csvContent = generateCSV(event.results);
  console.log("Generated CSV with", csvContent.split("\n").length, "rows");

  // Upload CSV to S3
  const putCommand = new PutObjectCommand({
    Bucket: bucket,
    Key: csvKey,
    Body: csvContent,
    ContentType: "text/csv",
    ContentDisposition: `attachment; filename="auction-results-${event.jobId}.csv"`,
  });

  await s3Client.send(putCommand);
  console.log("CSV uploaded to S3:", csvKey);

  // Generate presigned URL for download (24 hours expiry)
  const getCommand = new GetObjectCommand({
    Bucket: bucket,
    Key: csvKey,
  });

  const downloadUrl = await getSignedUrl(s3Client, getCommand, {
    expiresIn: 86400, // 24 hours
  });

  // Calculate summary
  const successful = event.results.filter((r) => r.data !== null).length;
  const failed = event.results.length - successful;

  return {
    csvKey,
    downloadUrl,
    summary: {
      total: event.results.length,
      successful,
      failed,
    },
  };
};
