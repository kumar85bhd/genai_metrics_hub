-- Initial data for applications
INSERT INTO apps (name, description, api_endpoint) VALUES
('Agent Studio', 'Integrated development environment for AI agents', 'http://agent-studio.internal/metrics'),
('Meeting Assistant', 'Real-time meeting transcription and summarization', 'http://meeting-assistant.internal/metrics'),
('Optimus Prime', 'Enterprise-grade chatbot for internal operations', 'http://optimus.internal/metrics'),
('Survey Creation', 'AI-powered survey design and analysis tool', 'http://survey-gen.internal/metrics'),
('Mind Map', 'Collaborative brainstorming and visual mapping tool', 'http://mind-map.internal/metrics')
ON CONFLICT (name) DO NOTHING;
