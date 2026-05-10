export const generateMockLogs = (count: number) => {
  const logs = [];
  const now = new Date();
  const models = ['gpt-4-turbo', 'gpt-3.5-turbo', 'claude-3-opus', 'claude-3-sonnet', 'gemini-1.5-pro', 'llama-3-70b'];
  const teams = ['engineering', 'product', 'marketing', 'sales', 'customer-support'];
  
  for (let i = 0; i < count; i++) {
    const isError = Math.random() > 0.95;
    const model = models[Math.floor(Math.random() * models.length)];
    const team = teams[Math.floor(Math.random() * teams.length)];

    let error_type = 'unknown';
    let status = 'success';

    if (isError) {
      status = 'failure';
      const errRand = Math.random();
      if (errRand < 0.3) {
        error_type = 'timeout';
      } else if (errRand < 0.6) {
        error_type = 'rate_limit';
      } else if (errRand < 0.8) {
        error_type = 'bad_request';
      } else {
        error_type = 'provider_error';
      }
    }

    logs.push({
      id: `mock-${i}`,
      startTime: new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      team_id: team,
      model: model,
      total_tokens: Math.floor(Math.random() * 1000) + 50,
      status,
      error_type: isError ? error_type : null
    });
  }
  return logs;
};
