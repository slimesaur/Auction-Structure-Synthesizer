#!/usr/bin/env node

import { program } from "commander";
import path from "path";
import fs from "fs/promises";
import { readPDFsFromDirectory } from "./pdf-reader.js";
import { extractAuctionData } from "./extractor.js";
import { writeResultsToCSV } from "./csv-writer.js";
import type { ExtractionResult } from "./types.js";

async function ensureDirectoryExists(dirPath: string): Promise<void> {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

async function main(inputDir: string, outputDir: string): Promise<void> {
  console.log("Auction Auto Prospector");
  console.log("=======================\n");

  // Read PDFs
  console.log(`Reading PDFs from: ${inputDir}`);
  const pdfFiles = await readPDFsFromDirectory(inputDir);

  if (pdfFiles.length === 0) {
    console.log("No PDF files found in the input directory.");
    return;
  }

  console.log(`Found ${pdfFiles.length} PDF file(s)\n`);

  // Process each PDF
  const results: ExtractionResult[] = [];

  for (let i = 0; i < pdfFiles.length; i++) {
    const pdf = pdfFiles[i];
    console.log(`[${i + 1}/${pdfFiles.length}] Processing: ${pdf.filename}`);

    const { data, error } = await extractAuctionData(pdf.text);

    if (data) {
      console.log(`  OK - ${data.tipo_leilao} | ${data.tipo_imovel} | ${data.cidade || "N/A"}`);
    } else {
      console.log(`  FAILED - ${error}`);
    }

    results.push({
      filename: pdf.filename,
      data,
      error,
    });
  }

  // Ensure output directory exists
  await ensureDirectoryExists(outputDir);

  // Write CSV
  const outputPath = path.join(outputDir, "extracted.csv");
  await writeResultsToCSV(results, outputPath);

  // Summary
  const successful = results.filter((r) => r.data !== null).length;
  const failed = results.length - successful;

  console.log("\n=======================");
  console.log("Summary:");
  console.log(`  Total: ${results.length}`);
  console.log(`  Successful: ${successful}`);
  console.log(`  Failed: ${failed}`);
  console.log(`\nOutput: ${outputPath}`);
}

program
  .name("auction-auto-prospector")
  .description("Extract information from Brazilian auction notice PDFs")
  .option("-i, --input <dir>", "Input directory with PDF files", "./notices")
  .option("-o, --output <dir>", "Output directory for CSV", "./output")
  .action(async (options) => {
    const inputDir = path.resolve(options.input);
    const outputDir = path.resolve(options.output);

    try {
      await main(inputDir, outputDir);
    } catch (error) {
      console.error(
        "Error:",
        error instanceof Error ? error.message : "Unknown error"
      );
      process.exit(1);
    }
  });

program.parse();
