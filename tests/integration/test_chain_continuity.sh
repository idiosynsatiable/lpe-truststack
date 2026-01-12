#!/bin/bash
set -e

# Integration Test: Chain Continuity
# This test verifies that the hash chain is properly maintained across multiple records

TEST_DB="./test_chain.db"
CLI="../../target/release/lpe-cli"

echo "=== Test: Chain Continuity ==="

# Clean up
rm -f "$TEST_DB"

# Initialize DB
$CLI --db "sqlite://$TEST_DB" init

# Create test context
cat > context.json <<EOF
{
  "user_id": "test_user",
  "tool": "test_tool",
  "tags": ["test"]
}
EOF

# Create multiple records
echo "Creating record 1..."
echo "content1" > artifact1.txt
$CLI --db "sqlite://$TEST_DB" sign \
  --file artifact1.txt \
  --context-json context.json

echo "Creating record 2..."
echo "content2" > artifact2.txt
$CLI --db "sqlite://$TEST_DB" sign \
  --file artifact2.txt \
  --context-json context.json

echo "Creating record 3..."
echo "content3" > artifact3.txt
$CLI --db "sqlite://$TEST_DB" sign \
  --file artifact3.txt \
  --context-json context.json

# Verify chain
echo "Verifying chain continuity..."
$CLI --db "sqlite://$TEST_DB" verify

echo "PASS: Chain continuity verified across 3 records"

# Export and verify the chain can be re-imported
echo "Exporting chain..."
$CLI --db "sqlite://$TEST_DB" export --out export.jsonl

RECORD_COUNT=$(wc -l < export.jsonl)
if [ "$RECORD_COUNT" -ne 3 ]; then
  echo "FAIL: Expected 3 records in export, got $RECORD_COUNT"
  exit 1
fi

echo "PASS: Export contains correct number of records"

# Clean up
rm -f "$TEST_DB" context.json artifact*.txt export.jsonl

echo "=== Test Passed ==="
