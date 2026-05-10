# GenAI Metrics SDK

A standardized software development kit to help application teams integrate with the GenAI Metrics Platform.

## Motivation

To ensure scale and reliability across multiple backend services and applications, the GenAI Metrics Platform relies on a Federated Ownership model. Product teams collect and calculate their own metrics, while the platform ingests, stores, and visualizes them.

This SDK provides a standardized way to construct the `/metrics` API endpoint, ensuring the data schema stays in sync across the organization without manual crafting of JSON payloads.

## Features

- **Standardized Types**: Reusable interfaces for integration.
- **Metric Registration**: Helps detect duplicate keys and unsupported metric types early.
- **Response Builder**: Maps raw values to standardized spec payload.
- **Auto-Discovery Ready**: Exposes `/config` endpoint hooks for scalable future onboarding.

## Installation

```bash
npm install @your-org/genai-metrics-sdk
```

## Quick Start

```typescript
import express from 'express'
import { MetricsRegistry, MetricsResponseBuilder, createMetricsRouter } from '@your-org/genai-metrics-sdk';

const app = express();

// 1. Initialize Registry
const registry = new MetricsRegistry();

// 2. Register Metrics
registry.registerMany([
  { key: 'chats_sent', label: 'Chats Sent', type: 'usage' },
  { key: 'errors', label: 'Errors', type: 'reliability' }
]);

// 3. Initialize Response Builder
const builder = new MetricsResponseBuilder('My Awesome App', registry);

// 4. Expose Router
app.use('/metrics', createMetricsRouter(builder, async ({ from, to }) => {
  // Query your DB or internal services to compute metrics.
  return {
    chats_sent: 500,
    errors: 10
  };
}));

app.listen(3001);
```
