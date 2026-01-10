#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { AuctionExtractorStack } from "../lib/auction-extractor-stack";

const app = new cdk.App();

new AuctionExtractorStack(app, "AuctionExtractorStack", {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || "us-east-1",
  },
  description: "Auction PDF Extractor - Serverless web application",
});
