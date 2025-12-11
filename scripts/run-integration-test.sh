#!/bin/bash

echo "========================================"
echo "Running Face Attendance Integration Test"
echo "========================================"
echo ""

# Check if services are running
echo "Checking if services are running..."

# Check API
if curl -s http://localhost:3001 > /dev/null 2>&1; then
    echo "✓ NestJS API is running"
else
    echo "✗ NestJS API is not running (http://localhost:3001)"
    echo "Please start services with: docker-compose up -d"
    exit 1
fi

# Check Face Service
if curl -s http://localhost:8000 > /dev/null 2>&1; then
    echo "✓ Face Service is running"
else
    echo "✗ Face Service is not running (http://localhost:8000)"
    echo "Please start services with: docker-compose up -d"
    exit 1
fi

echo ""
echo "All services are running. Starting integration test..."
echo ""

# Run the test
cd tests
python3 integration_test.py
TEST_RESULT=$?

if [ $TEST_RESULT -eq 0 ]; then
    echo ""
    echo "========================================"
    echo "✓ Integration test completed successfully!"
    echo "========================================"
    exit 0
else
    echo ""
    echo "========================================"
    echo "✗ Integration test failed!"
    echo "========================================"
    exit 1
fi
