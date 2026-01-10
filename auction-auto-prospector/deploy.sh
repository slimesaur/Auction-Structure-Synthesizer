#!/bin/bash
set -e

echo "========================================="
echo "Auction Auto Prospector - Deployment"
echo "========================================="

# Step 1: Install dependencies
echo ""
echo "Step 1: Installing dependencies..."
echo "-----------------------------------------"

# Install infrastructure dependencies (includes esbuild for bundling)
cd infrastructure
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..

# Step 2: Deploy infrastructure
echo ""
echo "Step 2: Deploying AWS infrastructure..."
echo "-----------------------------------------"

cd infrastructure
npx cdk bootstrap --require-approval never 2>/dev/null || true
npx cdk deploy --all --require-approval never

# Capture outputs
API_URL=$(aws cloudformation describe-stacks --stack-name AuctionExtractorStack --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue" --output text)
FRONTEND_BUCKET=$(aws cloudformation describe-stacks --stack-name AuctionExtractorStack --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)
FRONTEND_URL=$(aws cloudformation describe-stacks --stack-name AuctionExtractorStack --query "Stacks[0].Outputs[?OutputKey=='FrontendUrl'].OutputValue" --output text)
API_KEY_ID=$(aws cloudformation describe-stacks --stack-name AuctionExtractorStack --query "Stacks[0].Outputs[?OutputKey=='ApiKeyId'].OutputValue" --output text)

cd ..

# Step 3: Build frontend with API URL
echo ""
echo "Step 3: Building frontend..."
echo "-----------------------------------------"

cd frontend
echo "VITE_API_URL=${API_URL}" > .env
npm run build
cd ..

# Step 4: Deploy frontend to S3
echo ""
echo "Step 4: Deploying frontend to S3..."
echo "-----------------------------------------"

aws s3 sync frontend/dist "s3://${FRONTEND_BUCKET}" --delete

# Step 5: Get API Key value
echo ""
echo "Step 5: Getting API Key..."
echo "-----------------------------------------"

API_KEY_VALUE=$(aws apigateway get-api-key --api-key "$API_KEY_ID" --include-value --query "value" --output text)

# Done!
echo ""
echo "========================================="
echo "Deployment Complete!"
echo "========================================="
echo ""
echo "Frontend URL: ${FRONTEND_URL}"
echo "API URL: ${API_URL}"
echo "API Key: ${API_KEY_VALUE}"
echo ""
echo "Share the Frontend URL and API Key with your users."
