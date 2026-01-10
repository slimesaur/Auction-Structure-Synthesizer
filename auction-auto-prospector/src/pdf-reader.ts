import fs from "fs/promises";
import path from "path";
import pdfParse from "pdf-parse";
import type { PDFFile } from "./types.js";

export async function readPDFsFromDirectory(dirPath: string): Promise<PDFFile[]> {
  const files = await fs.readdir(dirPath);
  const pdfFiles = files.filter((file) => file.toLowerCase().endsWith(".pdf"));

  const results: PDFFile[] = [];

  for (const filename of pdfFiles) {
    const filepath = path.join(dirPath, filename);
    const text = await extractTextFromPDF(filepath);
    results.push({ filename, filepath, text });
  }

  return results;
}

export async function extractTextFromPDF(filepath: string): Promise<string> {
  const dataBuffer = await fs.readFile(filepath);
  const data = await pdfParse(dataBuffer);
  return data.text;
}
