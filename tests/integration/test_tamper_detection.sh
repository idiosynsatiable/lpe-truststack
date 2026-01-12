#!/bin/bash
set -e

# Integration Test: Tamper Detection
# This test verifies that the LPE chain verification detects a tampered record

TEST_DB="./test_tamper.db"
CLI="../../target/release/lpe-cli"

echo "=== Test: Tamper Detection ==="

# Clean up
rm -f "$TEST_DB"

# Initialize DB
$CLI --db "sqlite://$TEST_DB" init

# Create test context
cat > context1.json <<EOF
{
  "user_id": "test_user",
  "tool": "test_tool",
  "tags": ["test"]
}
EOF

# Create a test file
echo "original content" > test_artifact.txt

# Create first record
echo "Creating first record..."
$CLI --db "sqlite://$TEST_DB" sign \
  --file test_artifact.txt \
  --context-json context1.json \
  --sign

# Verify chain (should pass)
echo "Verifying chain (should pass)..."
$CLI --db "sqlite://$TEST_DB" verify

# Tamper with the database directly
echo "Tampering with database..."
sqlite3 "$TEST_DB" "UPDATE records SET content_hash='tampered_hash' WHERE id=(SELECT id FROM records LIMIT 1)"

# Verify chain (should fail)
echo "Verifying chain after tampering (should fail)..."
if $CLI --db "sqlite://$TEST_DB" verify; then
  echo "FAIL: Chain verification should have failed but passed"
  exit 1
else
  echo "PASS: Chain verification correctly detected tampering"
fi

# Clean up
rm -f "$TEST_DB" context1.json test_artifact.txt

echo "=== Test Passed ==="
