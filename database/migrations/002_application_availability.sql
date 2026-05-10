CREATE TABLE IF NOT EXISTS application_availability (
    app_name VARCHAR(100) PRIMARY KEY,
    status VARCHAR(50) NOT NULL,
    response_time_ms INT,
    last_checked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_failure_reason TEXT
);
