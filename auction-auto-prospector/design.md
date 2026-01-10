# auction-auto-prospector

## Overview

CLI service that take auction notices and extracts pre determined information.

## Requirements

- Service should be able to receives a PDF file for individual auctions
- It should be able to extract predetermined information and output in a CSV file

## Assumptions

- Auction notices will be in Brazilian Portuguese
- Required information will be in Brazilian Portuguese

## Components

1. PDF reader: takes PDF files from a local directory and converts to MD (markdown)

2. GenAI Extractor: passes to AWS Bedrock pipeline prompt to extract necessary data (required fields can be found in `./fields.md`)

3. CSV writer: Write CSV with the fields and the values extracted

## Use Case

- User adds PDF files to directory
- Runs service command
- Service process and outputs the CSV in local output directory
