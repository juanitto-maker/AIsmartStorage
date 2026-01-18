#!/bin/bash

###############################################################################
# Upload models to Cloudflare R2
#
# Prerequisites:
#   1. Rclone installed (https://rclone.org/install/)
#   2. R2 remote configured (rclone config)
#
# Usage:
#   ./scripts/upload-to-r2.sh
#
# Environment Variables:
#   R2_BUCKET - Your R2 bucket name (default: smart-storage-ai-models)
###############################################################################

set -e  # Exit on error

# Configuration
R2_BUCKET="${R2_BUCKET:-smart-storage-ai-models}"
MODELS_DIR="models-to-upload/mobile"
MANIFEST_FILE="public/manifest.json"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if rclone is installed
if ! command -v rclone &> /dev/null; then
    echo -e "${RED}❌ rclone is not installed!${NC}"
    echo ""
    echo "Install rclone:"
    echo "  Linux/Mac: curl https://rclone.org/install.sh | sudo bash"
    echo "  Windows: choco install rclone"
    echo ""
    exit 1
fi

# Check if r2 remote is configured
if ! rclone listremotes | grep -q "^r2:"; then
    echo -e "${RED}❌ rclone 'r2' remote not configured!${NC}"
    echo ""
    echo "Configure rclone for R2:"
    echo "  1. Run: rclone config"
    echo "  2. Choose: n) New remote"
    echo "  3. Name: r2"
    echo "  4. Storage: s3"
    echo "  5. Provider: Cloudflare"
    echo "  6. Enter your R2 Access Key ID and Secret"
    echo "  7. Endpoint: https://<ACCOUNT_ID>.r2.cloudflarestorage.com"
    echo ""
    exit 1
fi

# Check if models directory exists
if [ ! -d "$MODELS_DIR" ]; then
    echo -e "${RED}❌ Models directory not found: $MODELS_DIR${NC}"
    echo ""
    echo "Create directory and add model files:"
    echo "  mkdir -p $MODELS_DIR"
    echo "  cp your-models/*.gguf $MODELS_DIR/"
    echo "  cp your-models/*.onnx $MODELS_DIR/"
    echo ""
    exit 1
fi

# Count model files
MODEL_COUNT=$(find "$MODELS_DIR" -type f \( -name "*.gguf" -o -name "*.onnx" -o -name "*.bin" -o -name "*.wasm" -o -name "*.traineddata*" \) | wc -l)

if [ "$MODEL_COUNT" -eq 0 ]; then
    echo -e "${YELLOW}⚠️  No model files found in $MODELS_DIR${NC}"
    echo "Supported formats: .gguf, .onnx, .bin, .wasm, .traineddata"
    exit 1
fi

echo -e "${GREEN}📦 Smart Storage AI - R2 Upload${NC}"
echo ""
echo "Configuration:"
echo "  Bucket: $R2_BUCKET"
echo "  Models: $MODELS_DIR ($MODEL_COUNT files)"
echo ""

# Confirm upload
read -p "Upload models to R2? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Upload cancelled."
    exit 0
fi

# Upload models
echo ""
echo -e "${GREEN}⬆️  Uploading models...${NC}"
rclone copy "$MODELS_DIR" "r2:$R2_BUCKET/mobile" \
  --progress \
  --checksum \
  --s3-chunk-size=10M \
  --transfers=4

echo ""
echo -e "${GREEN}✓ Models uploaded${NC}"

# Upload manifest if exists
if [ -f "$MANIFEST_FILE" ]; then
    echo ""
    echo -e "${GREEN}⬆️  Uploading manifest.json...${NC}"
    rclone copy "$MANIFEST_FILE" "r2:$R2_BUCKET/" \
      --checksum
    echo -e "${GREEN}✓ Manifest uploaded${NC}"
else
    echo ""
    echo -e "${YELLOW}⚠️  manifest.json not found (skip)${NC}"
    echo "Generate it with: node scripts/generate-manifest.js"
fi

# Verify upload
echo ""
echo -e "${GREEN}📋 Verifying upload...${NC}"
rclone ls "r2:$R2_BUCKET/mobile" | head -20

echo ""
echo -e "${GREEN}✅ Upload complete!${NC}"
echo ""
echo "Your models are now available at:"
echo "  https://pub-XXXXXXXX.r2.dev/mobile/<filename>"
echo ""
echo "Get your public bucket URL:"
echo "  1. Go to Cloudflare R2 dashboard"
echo "  2. Click your bucket"
echo "  3. Settings → Public access → Copy URL"
echo ""
echo "Next steps:"
echo "  1. Copy your R2 public URL"
echo "  2. Update src/lib/modelRegistry.ts with the URL"
echo "  3. Test download in your app"
