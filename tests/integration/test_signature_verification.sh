#!/bin/bash
set -e

# Integration Test: Signature Verification
# This test verifies that signed records can be verified offline

TEST_DB="./test_signature.db"
CLI="../../target/release/lpe-cli"

echo "=== Test: Signature Verification ==="

# Clean up
rm -f "$TEST_DB"

# Initialize DB
$CLI --db "sqlite://$TEST_DB" init

# Create test context
cat > context1.json <<EOF
{
  "user_id": "test_user",
  "tool": "test_tool",
  "tags": ["test", "signed"]
}
EOF

# Create a test file
echo "signed content" > test_artifact.txt

# Create signed record
echo "Creating signed record..."
OUTPUT=$($CLI --db "sqlite://$TEST_DB" sign \
  --file test_artifact.txt \
  --context-json context1.json \
  --sign)

echo "$OUTPUT"

# Extract record_hash, signer_pubkey, and signature from output
RECORD_HASH=$(echo "$OUTPUT" | grep "record_hash=" | cut -d'=' -f2)
SIGNER_PUBKEY=$(echo "$OUTPUT" | grep "signer_pubkey=" | cut -d'=' -f2)
SIGNATURE=$(echo "$OUTPUT" | grep "signature=" | cut -d'=' -f2)

if [ -z "$RECORD_HASH" ] || [ -z "$SIGNER_PUBKEY" ] || [ -z "$SIGNATURE" ]; then
  echo "FAIL: Could not extract signature details from CLI output"
  exit 1
fi

echo "Record hash: $RECORD_HASH"
echo "Signer pubkey: $SIGNER_PUBKEY"
echo "Signature: $SIGNATURE"

# Verify the chain (which includes signature verification)
echo "Verifying chain with signature..."
$CLI --db "sqlite://$TEST_DB" verify

echo "PASS: Signature verification succeeded"

# Clean up
rm -f "$TEST_DB" context1.json test_artifact.txt

echo "=== Test Passed ==="
