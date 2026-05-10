-- Database Schema for GenAI Metrics System

-- Table for tracking applications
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
    dimensions JSONB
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
    aggregation_type VARCHAR(50) NOT NULL, -- e.g., 'sum', 'avg'
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uniq_metrics_daily UNIQUE (app_name, metric_key, aggregation_period)
);

CREATE TABLE IF NOT EXISTS metrics_weekly (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    metric_key VARCHAR(100) NOT NULL,
    aggregated_value NUMERIC NOT NULL,
    aggregation_period DATE NOT NULL, -- usually start of week
    aggregation_type VARCHAR(50) NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uniq_metrics_weekly UNIQUE (app_name, metric_key, aggregation_period)
);

CREATE TABLE IF NOT EXISTS metrics_monthly (
    id SERIAL PRIMARY KEY,
    app_name VARCHAR(100) NOT NULL,
    metric_key VARCHAR(100) NOT NULL,
    aggregated_value NUMERIC NOT NULL,
    aggregation_period DATE NOT NULL, -- usually start of month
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

-- Initial data for applications
INSERT INTO apps (name, description, api_endpoint) VALUES
('Agent Studio', 'Integrated development environment for AI agents', 'http://agent-studio.internal/metrics'),
('Meeting Assistant', 'Real-time meeting transcription and summarization', 'http://meeting-assistant.internal/metrics'),
('Optimus Prime', 'Enterprise-grade chatbot for internal operations', 'http://optimus.internal/metrics'),
('Survey Creation', 'AI-powered survey design and analysis tool', 'http://survey-gen.internal/metrics'),
('Mind Map', 'Collaborative brainstorming and visual mapping tool', 'http://mind-map.internal/metrics')
ON CONFLICT (name) DO NOTHING;
