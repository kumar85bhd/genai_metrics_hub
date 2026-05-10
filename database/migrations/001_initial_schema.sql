-- Database Schema for GenAI Metrics System

CREATE TABLE IF NOT EXISTS schema_migrations (
    migration_id VARCHAR(255) PRIMARY KEY,
    description TEXT,
    applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS apps (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    api_endpoint TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Layer 1: Raw Metrics Storage (Immutable)
CREATE TABLE IF NOT EXISTS metrics_raw (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    metric_key VARCHAR(100) NOT NULL,
    metric_value NUMERIC NOT NULL,
    metric_type VARCHAR(50) NOT NULL,
    provider_period_start DATE NOT NULL,
    provider_period_end DATE NOT NULL,
    ingested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    schema_version VARCHAR(20),
    sdk_version VARCHAR(20),
    provider_status VARCHAR(50),
    dimensions JSONB,
    CONSTRAINT uniq_metrics_raw UNIQUE (app_name, metric_key, provider_period_start, provider_period_end)
);

CREATE INDEX IF NOT EXISTS idx_metrics_raw_app_metric ON metrics_raw(app_name, metric_key);
CREATE INDEX IF NOT EXISTS idx_metrics_raw_period ON metrics_raw(provider_period_start, provider_period_end);

-- Layer 2: Aggregated Storage
CREATE TABLE IF NOT EXISTS metrics_daily (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    metric_key VARCHAR(100) NOT NULL,
    aggregated_value NUMERIC NOT NULL,
    aggregation_period DATE NOT NULL,
    aggregation_type VARCHAR(50) NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uniq_metrics_daily UNIQUE (app_name, metric_key, aggregation_period)
);

CREATE TABLE IF NOT EXISTS metrics_weekly (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    metric_key VARCHAR(100) NOT NULL,
    aggregated_value NUMERIC NOT NULL,
    aggregation_period DATE NOT NULL,
    aggregation_type VARCHAR(50) NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uniq_metrics_weekly UNIQUE (app_name, metric_key, aggregation_period)
);

CREATE TABLE IF NOT EXISTS metrics_monthly (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    metric_key VARCHAR(100) NOT NULL,
    aggregated_value NUMERIC NOT NULL,
    aggregation_period DATE NOT NULL,
    aggregation_type VARCHAR(50) NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uniq_metrics_monthly UNIQUE (app_name, metric_key, aggregation_period)
);

-- Layer 3: Provider Health History
CREATE TABLE IF NOT EXISTS provider_health_history (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    provider_status VARCHAR(50) NOT NULL,
    response_time INT,
    last_successful_sync TIMESTAMP WITH TIME ZONE,
    last_failed_sync TIMESTAMP WITH TIME ZONE,
    consecutive_failures INT DEFAULT 0,
    stale_state BOOLEAN DEFAULT FALSE,
    ingestion_errors TEXT,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_provider_health_app ON provider_health_history(app_name, recorded_at);

-- Ingestion Tracking
CREATE TABLE IF NOT EXISTS ingestion_runs (
    run_id UUID PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL,
    retry_count INT DEFAULT 0,
    failure_reason TEXT,
    duration_ms INT
);

CREATE INDEX IF NOT EXISTS idx_ingestion_runs_app ON ingestion_runs(app_name, started_at);
