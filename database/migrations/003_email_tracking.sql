CREATE TABLE IF NOT EXISTS email_delivery_runs (
    run_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) NOT NULL,
    retry_count INT DEFAULT 0,
    failure_reason TEXT,
    recipients TEXT
);
