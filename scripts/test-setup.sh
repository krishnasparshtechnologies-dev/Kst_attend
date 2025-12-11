#!/bin/bash

echo "========================================"
echo "Face Attendance System - Setup Test"
echo "========================================"
echo ""

# Check Docker
echo "Checking Docker..."
if command -v docker &> /dev/null; then
    echo "✓ Docker is installed: $(docker --version)"
else
    echo "✗ Docker is not installed"
    exit 1
fi

# Check Docker Compose
echo "Checking Docker Compose..."
if command -v docker-compose &> /dev/null; then
    echo "✓ Docker Compose is installed: $(docker-compose --version)"
else
    echo "✗ Docker Compose is not installed"
    exit 1
fi

# Check Node.js
echo "Checking Node.js..."
if command -v node &> /dev/null; then
    echo "✓ Node.js is installed: $(node --version)"
else
    echo "✗ Node.js is not installed"
    exit 1
fi

# Check npm
echo "Checking npm..."
if command -v npm &> /dev/null; then
    echo "✓ npm is installed: $(npm --version)"
else
    echo "✗ npm is not installed"
    exit 1
fi

# Check Python
echo "Checking Python..."
if command -v python3 &> /dev/null; then
    echo "✓ Python is installed: $(python3 --version)"
else
    echo "✗ Python is not installed"
    exit 1
fi

echo ""
echo "========================================"
echo "✓ All prerequisites are installed!"
echo "========================================"
echo ""
echo "Next steps:"
echo "1. Run 'npm install' to install dependencies"
echo "2. Run 'docker-compose up --build' to start services"
echo "3. Run 'npm run db:generate -w @repo/database' to generate Prisma client"
echo "4. Run 'npm run db:push -w @repo/database' to initialize database"
echo "5. Run 'cd tests && pip install -r requirements.txt && python integration_test.py' to run tests"
