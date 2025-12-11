# Monorepo Project Scaffold

This is a monorepo containing a Next.js web app, a NestJS API service, a Python FastAPI service, and shared packages.

## Structure

- `apps/web`: Next.js Web App
- `apps/api`: NestJS API Service
- `apps/face-service`: Python FastAPI Service
- `packages/ui`: Shared React UI components
- `packages/types`: Shared TypeScript types
- `packages/database`: Prisma Database client
- `packages/eslint-config`: Shared ESLint configurations
- `packages/tsconfig`: Shared TSConfig bases

## Setup

### Prerequisites

- Node.js 20+
- NPM
- Docker & Docker Compose

### Installation

```bash
npm install
```

### Development

To start the development server for all apps:

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Docker

To run all services using Docker Compose:

```bash
docker-compose up --build
```

### Database Migration

To run database migrations:

```bash
# Generate Prisma Client
npm run db:generate -w @repo/database

# Push schema to database
npm run db:push -w @repo/database
```
