#!/bin/bash
set -e

echo "========================================"
echo "  LPE-TrustStack Integration Test Suite"
echo "========================================"
echo ""

# Build Rust components first
echo "Building Rust components..."
cd ..
source "$HOME/.cargo/env"
cargo build --release
cd tests

# Run integration tests
echo ""
echo "Running integration tests..."
echo ""

cd integration

chmod +x *.sh

./test_chain_continuity.sh
echo ""

./test_signature_verification.sh
echo ""

./test_tamper_detection.sh
echo ""

./test_webhook_idempotency.sh
echo ""

cd ..

echo "========================================"
echo "  All Tests Passed ✓"
echo "========================================"
