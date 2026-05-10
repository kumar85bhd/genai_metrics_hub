import express from 'express';
import { Pool } from 'pg';
import { generateMockLogs } from '../src/utils/mockData.js';

export const litellmRouter = express.Router();

const dbUrl = process.env.DATABASE_URL;
const isLocal = dbUrl ? (dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1') || dbUrl.includes('sslmode=disable')) : false;

const pool = dbUrl ? new Pool({
  connectionString: dbUrl,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
}) : null;

// --- Mock Data Fallback ---
let mockLogs: any[] = [];
let isUsingMockData = true;
let dbConnectionError = '';

if (!pool) {
  console.log("No DATABASE_URL provided. Using in-memory mock database for preview.");
  mockLogs = generateMockLogs(50000);
  dbConnectionError = 'No DATABASE_URL provided';
} else {
  // Test database connection
  pool.query('SELECT NOW()')
    .then(() => {
      console.log('✅ Successfully connected to PostgreSQL database!');
      isUsingMockData = false;
    })
    .catch(err => {
      console.error('❌ Failed to connect to PostgreSQL database. Please check your DATABASE_URL.');
      console.error(err.message);
      console.log("Falling back to in-memory mock database for preview.");
      mockLogs = generateMockLogs(50000);
      isUsingMockData = true;
      dbConnectionError = err.message;
    });
}

// --- Caching Implementation ---
  const cache = new Map<string, { data: any, ts: number }>();
  const CACHE_TTL_MS = 60000;

  const withCache = async (req: express.Request, res: express.Response, fetcher: () => Promise<any>) => {
    const sortedQuery = Object.keys(req.query).sort().map(k => `${k}=${req.query[k]}`).join('&');
    const cacheKey = `${req.path}?${sortedQuery}`;
    
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return res.json({ data: cached.data, cached: true, generated_at: new Date(cached.ts).toISOString() });
    }

    try {
      const data = await fetcher();
      cache.set(cacheKey, { data, ts: Date.now() });
      res.json({ data, cached: false, generated_at: new Date().toISOString() });
    } catch (error: any) {
      console.error(`Error in ${req.path}:`, error);
      res.status(500).json({ error: error.message });
    }
  };

  // --- SQL Helpers ---
  const buildWhereClause = (query: any, usePrefix = true) => {
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIdx = 1;

    const prefix = usePrefix ? 's.' : '';
    const timeCol = `COALESCE(${prefix}"completionStartTime", ${prefix}"startTime")`;

    if (query.range === 'custom' && query.start_date && query.end_date) {
      conditions.push(`${timeCol} >= $${paramIdx++}`);
      params.push(`${query.start_date} 00:00:00`);
      conditions.push(`${timeCol} <= $${paramIdx++}`);
      params.push(`${query.end_date} 23:59:59`);
    } else {
      let interval = "INTERVAL '1 day'";
      if (query.range === '7d') interval = "INTERVAL '7 days'";
      if (query.range === '30d') interval = "INTERVAL '30 days'";
      conditions.push(`${timeCol} >= NOW() - ${interval}`);
    }

    if (query.team && query.team !== 'all') {
      const teams = query.team.split(',');
      conditions.push(`COALESCE(${usePrefix ? 't.team_alias, s.team_id' : 'team_id::text'}, 'Unassigned') = ANY($${paramIdx++})`);
      params.push(teams);
    }

    if (query.model && query.model !== 'all') {
      const models = query.model.split(',');
      conditions.push(`${prefix}model = ANY($${paramIdx++})`);
      params.push(models);
    }

    if (query.status && query.status !== 'all') {
      conditions.push(`LOWER(${prefix}status) = $${paramIdx++}`);
      params.push(query.status.toLowerCase());
    }

    if (query.min_tokens && !isNaN(parseInt(query.min_tokens))) {
      conditions.push(`COALESCE(${prefix}total_tokens, ${prefix}prompt_tokens + ${prefix}completion_tokens, 0) >= $${paramIdx++}`);
      params.push(parseInt(query.min_tokens));
    }

    if (query.max_tokens && !isNaN(parseInt(query.max_tokens))) {
      conditions.push(`COALESCE(${prefix}total_tokens, ${prefix}prompt_tokens + ${prefix}completion_tokens, 0) <= $${paramIdx++}`);
      params.push(parseInt(query.max_tokens));
    }

    if (query.exclude_zero_tokens === 'true') {
      conditions.push(`COALESCE(${prefix}total_tokens, ${prefix}prompt_tokens + ${prefix}completion_tokens, 0) > 0`);
    }

    if (query.search) {
      conditions.push(`(${prefix}model ILIKE $${paramIdx} OR ${prefix}request_id ILIKE $${paramIdx} OR COALESCE(${usePrefix ? 't.team_alias' : 'team_id::text'}, '') ILIKE $${paramIdx})`);
      params.push(`%${query.search}%`);
      paramIdx++;
    }

    return {
      where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
      params
    };
  };

  // --- Mock Helpers ---
  const filterMockLogs = (query: any) => {
    const now = new Date();
    let startLimit = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    let endLimit = now;

    if (query.range === '7d') startLimit = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    if (query.range === '30d') startLimit = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    if (query.range === 'custom' && query.start_date && query.end_date) {
      startLimit = new Date(`${query.start_date}T00:00:00Z`);
      endLimit = new Date(`${query.end_date}T23:59:59Z`);
    }

    return mockLogs.filter(log => {
      const ts = new Date(log.startTime || log.created_at || log.request_time);
      if (ts < startLimit || ts > endLimit) return false;
      
      if (query.team && query.team !== 'all') {
        const teams = query.team.split(',');
        if (!teams.includes(log.team_id || 'Unassigned')) return false;
      }
      
      if (query.model && query.model !== 'all') {
        const models = query.model.split(',');
        if (!models.includes(log.model)) return false;
      }

      if (query.status && query.status !== 'all') {
        if ((log.status || 'success').toLowerCase() !== query.status.toLowerCase()) return false;
      }

      if (query.search) {
        const s = query.search.toLowerCase();
        const matches = (log.model || '').toLowerCase().includes(s) || 
                        (log.request_id || '').toLowerCase().includes(s) || 
                        (log.team_id || 'Unassigned').toLowerCase().includes(s);
        if (!matches) return false;
      }

      if (query.min_tokens && (log.total_tokens || 0) < parseInt(query.min_tokens)) return false;
      if (query.max_tokens && (log.total_tokens || 0) > parseInt(query.max_tokens)) return false;
      if (query.exclude_zero_tokens === 'true' && (log.total_tokens || 0) === 0) return false;

      return true;
    });
  };

  // --- API Routes ---

  litellmRouter.get('/health', async (req, res) => {
    if (!isUsingMockData && pool) {
      try {
        const tables = ['LiteLLM_SpendLogs', 'LiteLLM_TeamTable', 'LiteLLM_UserTable'];
        const tableChecks = await Promise.all(tables.map(t => 
          pool.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = $1)`, [t])
        ));
        
        const results = tables.reduce((acc, name, i) => {
          acc[name] = tableChecks[i].rows[0].exists;
          return acc;
        }, {} as Record<string, boolean>);

        res.json({ 
          status: 'ok', 
          databaseConnected: true, 
          isUsingMockData: false, 
          tables: results,
          primaryTableFound: results['LiteLLM_SpendLogs']
        });
      } catch (e: any) {
        res.json({ status: 'ok', databaseConnected: true, isUsingMockData: false, primaryTableFound: false, error: e.message });
      }
    } else {
      res.json({ status: 'ok', databaseConnected: false, isUsingMockData: true, primaryTableFound: false, error: dbConnectionError });
    }
  });

  
  litellmRouter.get('/metrics/overview', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query, false);
        const query = `
          SELECT 
            COUNT(*) as total_requests,
            SUM(CASE WHEN LOWER(status) = 'failure' THEN 1 ELSE 0 END) as error_count,
            SUM(COALESCE(total_tokens, prompt_tokens + completion_tokens, 0)) as total_tokens
          FROM "LiteLLM_SpendLogs"
          ${where}
        `;
        const result = await pool.query(query, params);
        const row = result.rows[0];

        // Optimized team fetching
        let teams = [];
        try {
          const teamTableRes = await pool.query(`SELECT DISTINCT team_alias as team FROM "LiteLLM_TeamTable" WHERE team_alias IS NOT NULL`);
          teams = teamTableRes.rows.map(r => r.team);
        } catch (e) {
          const spendLogsTeams = await pool.query(`SELECT DISTINCT COALESCE(team_id, 'Unassigned') as team FROM "LiteLLM_SpendLogs" LIMIT 100`);
          teams = spendLogsTeams.rows.map(r => r.team);
        }
        const modelsResult = await pool.query(`SELECT DISTINCT model FROM "LiteLLM_SpendLogs" LIMIT 100`);

        const total = parseInt(row.total_requests) || 0;
        const errors = parseInt(row.error_count) || 0;

        return {
          total_requests: total,
          error_count: errors,
          success_count: total - errors,
          error_rate_pct: total > 0 ? ((errors / total) * 100).toFixed(1) : '0.0',
          total_tokens: parseInt(row.total_tokens) || 0,
          teams: teams,
          models: modelsResult.rows.map(r => r.model)
        };
      } else {
        const filtered = filterMockLogs(req.query);
        const total = filtered.length;
        const errors = filtered.filter(l => l.status && l.status.toLowerCase() === 'failure').length;
        return {
          total_requests: total,
          error_count: errors,
          success_count: total - errors,
          error_rate_pct: total > 0 ? ((errors / total) * 100).toFixed(1) : '0.0',
          total_tokens: filtered.reduce((a, b) => a + (b.total_tokens || 0), 0),
          teams: Array.from(new Set(mockLogs.map(l => l.team_id || 'Unassigned'))),
          models: Array.from(new Set(mockLogs.map(l => l.model)))
        };
      }
    });
  });

  litellmRouter.get('/metrics/requests-over-time', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query, false);
        const query = `
          SELECT 
            DATE_TRUNC('hour', COALESCE("completionStartTime", "startTime")) as time, 
            SUM(CASE WHEN LOWER(status) = 'success' THEN 1 ELSE 0 END) as success, 
            SUM(CASE WHEN LOWER(status) = 'failure' THEN 1 ELSE 0 END) as errors, 
            SUM(COALESCE(total_tokens, prompt_tokens + completion_tokens, 0)) as tokens 
          FROM "LiteLLM_SpendLogs"
          ${where} 
          GROUP BY time ORDER BY time ASC
        `;
        const result = await pool.query(query, params);
        return result.rows.map(r => ({ time: r.time, success: parseInt(r.success) || 0, errors: parseInt(r.errors) || 0, tokens: parseInt(r.tokens) || 0 }));
      } else {
        const filtered = filterMockLogs(req.query);
        return Array.from({length: 24}).map((_, i) => ({ time: new Date(Date.now() - (24-i)*3600*1000).toISOString(), success: Math.floor(Math.random() * 40) + 5, errors: Math.floor(Math.random() * 5), tokens: Math.floor(Math.random() * 1000) }));
      }
    });
  });

  litellmRouter.get('/metrics/model-usage', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query, false);
        const query = `
          SELECT model as name, COUNT(*) as value 
          FROM "LiteLLM_SpendLogs" 
          ${where} 
          GROUP BY model ORDER BY value DESC LIMIT 8
        `;
        const result = await pool.query(query, params);
        return result.rows.map(r => ({ name: r.name, value: parseInt(r.value) }));
      } else {
        const filtered = filterMockLogs(req.query);
        const map = new Map();
        filtered.forEach(log => {
          const m = log.model || 'Unknown';
          map.set(m, (map.get(m) || 0) + 1);
        });
        const result = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
        result.sort((a, b) => b.value - a.value);
        return result.slice(0, 8);
      }
    });
  });

  litellmRouter.get('/metrics/team-usage', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query);
        const query = `
          SELECT COALESCE(t.team_alias, s.team_id::text, 'Unassigned') as name, COUNT(*) as value 
          FROM "LiteLLM_SpendLogs" s
          LEFT JOIN "LiteLLM_TeamTable" t ON s.team_id = t.team_id
          ${where} 
          GROUP BY name ORDER BY value DESC LIMIT 10
        `;
        const result = await pool.query(query, params);
        return result.rows.map(r => ({ name: r.name, value: parseInt(r.value) }));
      } else {
        const filtered = filterMockLogs(req.query);
        const map = new Map();
        filtered.forEach(log => {
          const team = log.team_id || 'Unassigned';
          map.set(team, (map.get(team) || 0) + 1);
        });
        const result = Array.from(map.entries()).map(([name, value]) => ({ name, value }));
        result.sort((a, b) => b.value - a.value);
        return result.slice(0, 10);
      }
    });
  });

  litellmRouter.get('/metrics/team-performance', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query);
        const query = `
          SELECT 
            COALESCE(t.team_alias, s.team_id::text, 'Unassigned') as team,
            COUNT(*) as requests,
            SUM(CASE WHEN LOWER(s.status) = 'failure' THEN 1 ELSE 0 END) as errors
          FROM "LiteLLM_SpendLogs" s
          LEFT JOIN "LiteLLM_TeamTable" t ON s.team_id = t.team_id
          ${where}
          GROUP BY team
          ORDER BY requests DESC LIMIT 100
        `;
        const result = await pool.query(query, params);
        return result.rows.map(r => ({
          team: r.team,
          requests: parseInt(r.requests),
          errors: parseInt(r.errors),
          error_rate: parseInt(r.requests) > 0 ? ((parseInt(r.errors) / parseInt(r.requests)) * 100).toFixed(1) : '0.0'
        }));
      } else {
        const filtered = filterMockLogs(req.query);
        const map = new Map();
        filtered.forEach(log => {
          const team = log.team_id || 'Unassigned';
          if (!map.has(team)) map.set(team, { requests: 0, errors: 0 });
          const stat = map.get(team);
          stat.requests++;
          if ((log.status || 'success').toLowerCase() === 'failure') stat.errors++;
        });
        
        return Array.from(map.entries()).map(([team, stat]: any) => ({
          team,
          requests: stat.requests,
          errors: stat.errors,
          error_rate: stat.requests > 0 ? ((stat.errors / stat.requests) * 100).toFixed(1) : '0.0'
        })).sort((a: any, b: any) => b.requests - a.requests).slice(0, 100);
      }
    });
  });

  litellmRouter.get('/metrics/model-performance', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query, false);
        const query = `
          SELECT 
            model,
            COUNT(*) as requests,
            SUM(CASE WHEN LOWER(status) = 'failure' THEN 1 ELSE 0 END) as errors
          FROM "LiteLLM_SpendLogs"
          ${where}
          GROUP BY model
          ORDER BY requests DESC LIMIT 100
        `;
        const result = await pool.query(query, params);
        return result.rows.map(r => ({
          model: r.model,
          requests: parseInt(r.requests),
          errors: parseInt(r.errors),
          error_rate: parseInt(r.requests) > 0 ? ((parseInt(r.errors) / parseInt(r.requests)) * 100).toFixed(1) : '0.0'
        }));
      } else {
        const filtered = filterMockLogs(req.query);
        const map = new Map();
        filtered.forEach(log => {
          const m = log.model || 'Unknown';
          if (!map.has(m)) map.set(m, { requests: 0, errors: 0 });
          const stat = map.get(m);
          stat.requests++;
          if ((log.status || 'success').toLowerCase() === 'failure') stat.errors++;
        });
        
        return Array.from(map.entries()).map(([model, stat]: any) => ({
          model,
          requests: stat.requests,
          errors: stat.errors,
          error_rate: stat.requests > 0 ? ((stat.errors / stat.requests) * 100).toFixed(1) : '0.0'
        })).sort((a: any, b: any) => b.requests - a.requests).slice(0, 100);
      }
    });
  });

  litellmRouter.get('/metrics/errors', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const queryParams = { ...req.query };
        delete queryParams.status; // Ignore status filter for error metrics
        const { where, params } = buildWhereClause(queryParams, false);
        const errWhere = where ? `${where} AND LOWER(status) = 'failure'` : `WHERE LOWER(status) = 'failure'`;
        
        const typeQuery = `
          SELECT 
            COALESCE(t.team_alias, s.team_id::text, 'Unassigned') as error_type, 
            COUNT(*) as count
          FROM "LiteLLM_SpendLogs" s
          LEFT JOIN "LiteLLM_TeamTable" t ON s.team_id = t.team_id
          ${errWhere}
          GROUP BY error_type
          ORDER BY count DESC
        `;
        
        const recentFailuresQuery = `
          SELECT 
            s.request_id,
            COALESCE(s."completionStartTime", s."startTime") as timestamp,
            s.model,
            COALESCE(t.team_alias, s.team_id::text, 'Unassigned') as team,
            COALESCE(s.total_tokens, s.prompt_tokens + s.completion_tokens, 0) as tokens,
            true as is_error,
            row_to_json(s) as raw
          FROM "LiteLLM_SpendLogs" s 
          LEFT JOIN "LiteLLM_TeamTable" t ON s.team_id = t.team_id 
          ${errWhere}
          ORDER BY timestamp DESC LIMIT 20
        `;

        const [typeRes, recentRes] = await Promise.all([
          pool.query(typeQuery, params),
          pool.query(recentFailuresQuery, params)
        ]);

        return {
          recent_failures: recentRes.rows,
          by_type: typeRes.rows.map(r => ({ error_type: r.error_type, count: parseInt(r.count) }))
        };
      } else {
        const queryParams = { ...req.query };
        delete queryParams.status;
        const filtered = filterMockLogs(queryParams).filter(l => (l.status || 'success').toLowerCase() === 'failure');
        const recent_failures = filtered.slice(0, 20).map(l => ({
          request_id: l.request_id,
          timestamp: l.startTime || l.created_at || l.request_time,
          model: l.model,
          team: l.team_id || 'Unassigned',
          tokens: l.total_tokens || 0,
          is_error: true,
          raw: l
        }));
        
        return { 
          recent_failures, 
          by_type: Object.entries(filtered.reduce((acc: any, curr: any) => {
            const team = curr.team_id || 'Unassigned';
            acc[team] = (acc[team] || 0) + 1;
            return acc;
          }, {})).map(([type, count]) => ({ error_type: type, count }))
        };
      }
    });
  });

  litellmRouter.get('/metrics/throughput', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query, false);
        const query = `
          WITH stats AS (SELECT COUNT(*) as total, EXTRACT(EPOCH FROM (MAX(COALESCE("completionStartTime", "startTime")) - MIN(COALESCE("completionStartTime", "startTime")))) / 3600.0 as hours_diff FROM "LiteLLM_SpendLogs" ${where}), peak AS (SELECT DATE_TRUNC('hour', COALESCE("completionStartTime", "startTime")) as h, COUNT(*) as c FROM "LiteLLM_SpendLogs" ${where} GROUP BY h ORDER BY c DESC LIMIT 1) SELECT total / NULLIF(hours_diff, 0) as requests_per_hour, (SELECT h FROM peak) as peak_hour, (SELECT c FROM peak) as peak_count FROM stats;
        `;
        const result = await pool.query(query, params);
        const r = result.rows[0] || {};
        return {
          requests_per_hour: parseFloat(r.requests_per_hour) || 0,
          peak_hour: r.peak_hour ? new Date(r.peak_hour).toLocaleString() : 'N/A',
          peak_count: parseInt(r.peak_count) || 0
        };
      } else {
        const filtered = filterMockLogs(req.query);
        let total = filtered.length;
        if (total === 0) return { requests_per_hour: 0, peak_hour: 'N/A', peak_count: 0 };
        
        const hours = new Map();
        filtered.forEach(log => {
          const ts = new Date(log.startTime || log.created_at || log.request_time);
          ts.setMinutes(0, 0, 0);
          const h = ts.toISOString();
          hours.set(h, (hours.get(h) || 0) + 1);
        });

        const times = filtered.map(l => new Date(l.startTime || l.created_at || l.request_time).getTime());
        const max = Math.max(...times);
        const min = Math.min(...times);
        let hours_diff = (max - min) / (3600 * 1000);
        if (hours_diff <= 0) hours_diff = 1;

        let peak_hour = '';
        let peak_count = 0;
        hours.forEach((count, h) => {
          if (count > peak_count) {
            peak_count = count;
            peak_hour = h;
          }
        });

        return {
          requests_per_hour: total / hours_diff,
          peak_hour: new Date(peak_hour).toLocaleString(),
          peak_count
        };
      }
    });
  });

  litellmRouter.get('/metrics/top-failing-models', (req, res) => {
    withCache(req, res, async () => {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query, false);
        const query = `
          SELECT 
            model,
            COUNT(*) as requests,
            SUM(CASE WHEN LOWER(status) = 'failure' THEN 1 ELSE 0 END) as errors
          FROM "LiteLLM_SpendLogs"
          ${where}
          GROUP BY model
          HAVING COUNT(*) >= 5
        `;
        const result = await pool.query(query, params);
        return result.rows.map(r => ({
          model: r.model,
          requests: parseInt(r.requests),
          errors: parseInt(r.errors),
          error_rate: ((parseInt(r.errors) / parseInt(r.requests)) * 100).toFixed(1)
        })).sort((a, b) => parseFloat(b.error_rate) - parseFloat(a.error_rate));
      } else {
        const filtered = filterMockLogs(req.query);
        const map = new Map();
        filtered.forEach(log => {
          const m = log.model || 'Unknown';
          if (!map.has(m)) map.set(m, { requests: 0, errors: 0 });
          const stat = map.get(m);
          stat.requests++;
          if ((log.status || 'success').toLowerCase() === 'failure') stat.errors++;
        });
        
        return Array.from(map.entries())
          .filter(([_, stat]: any) => stat.requests >= 2) // lower threshold for mock
          .map(([model, stat]: any) => ({
            model,
            requests: stat.requests,
            errors: stat.errors,
            error_rate: ((stat.errors / stat.requests) * 100).toFixed(1)
          }))
          .sort((a, b) => parseFloat(b.error_rate) - parseFloat(a.error_rate));
      }
    });
  });

  litellmRouter.get('/requests/recent', async (req, res) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    try {
      if (!isUsingMockData && pool) {
        const { where, params } = buildWhereClause(req.query);
        const query = `
          SELECT 
            s.request_id,
            COALESCE(s."completionStartTime", s."startTime") as timestamp,
            s.model,
            COALESCE(t.team_alias, s.team_id::text, 'Unassigned') as team,
            COALESCE(s.total_tokens, s.prompt_tokens + s.completion_tokens, 0) as tokens,
            (LOWER(s.status) = 'failure') as is_error,
            row_to_json(s) as raw
          FROM "LiteLLM_SpendLogs" s 
          LEFT JOIN "LiteLLM_TeamTable" t ON s.team_id = t.team_id 
          ${where}
          ORDER BY timestamp DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}
        `;
        const result = await pool.query(query, [...params, limit, offset]);
        
        const countQuery = `SELECT COUNT(*) FROM "LiteLLM_SpendLogs" s LEFT JOIN "LiteLLM_TeamTable" t ON s.team_id = t.team_id ${where}`;
        const countResult = await pool.query(countQuery, params);
        const total = parseInt(countResult.rows[0].count);

        res.json({
          data: result.rows,
          page,
          total_pages: Math.ceil(total / limit),
          total_records: total
        });
      } else {
        res.json({ data: [], page: 1, total_pages: 0, total_records: 0 });
      }
    } catch (error: any) {
      console.error("Database error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  
// --- DB Query APIs (Isolated) ---

  const getIsolatedPool = (config: any) => {
    const poolConfig: any = {
      host: config.host,
      port: parseInt(config.port),
      database: config.database,
      user: config.user,
      password: config.password,
      max: 1,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000
    };

    if (config.ssl) {
      poolConfig.ssl = { rejectUnauthorized: false };
    }

    return new Pool(poolConfig);
  };

  litellmRouter.post('/db-query/connect', async (req, res) => {
    const { config } = req.body;
    if (!config) return res.status(400).json({ error: 'Connection config is required' });
    
    const tempPool = getIsolatedPool(config);
    try {
      await tempPool.query('SELECT 1');
      res.json({ success: true, message: 'Connected successfully' });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    } finally {
      await tempPool.end();
    }
  });

  litellmRouter.post('/db-query/tables', async (req, res) => {
    const { config } = req.body;
    if (!config) return res.status(400).json({ error: 'Connection config is required' });

    const tempPool = getIsolatedPool(config);
    try {
      const result = await tempPool.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);
      res.json({ data: result.rows.map(r => r.table_name) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    } finally {
      await tempPool.end();
    }
  });

  litellmRouter.post('/db-query/table/:name', async (req, res) => {
    const { config } = req.body;
    const tableName = req.params.name;
    if (!config) return res.status(400).json({ error: 'Connection config is required' });

    const tempPool = getIsolatedPool(config);
    try {
      const columnsRes = await tempPool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position
      `, [tableName]);

      const countRes = await tempPool.query(`
        SELECT reltuples::bigint AS estimate 
        FROM pg_class 
        WHERE relname = $1
      `, [tableName]);

      res.json({ 
        data: {
          name: tableName,
          columns: columnsRes.rows,
          rowCount: parseInt(countRes.rows[0]?.estimate || '0')
        } 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    } finally {
      await tempPool.end();
    }
  });

  litellmRouter.post('/db-query/run', async (req, res) => {
    const { config, sql, limit = 100, offset = 0 } = req.body;
    if (!config) return res.status(400).json({ error: 'Connection config is required' });
    if (!sql) return res.status(400).json({ error: 'SQL query is required' });

    const cleanSql = sql.trim().toUpperCase();
    if (!cleanSql.startsWith('SELECT') && !cleanSql.startsWith('WITH')) {
      return res.status(400).json({ error: 'Only SELECT and WITH queries are allowed' });
    }

    const dangerousKeywords = ['INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'TRUNCATE', 'GRANT', 'REVOKE', 'CREATE'];
    for (const keyword of dangerousKeywords) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(sql)) {
        return res.status(400).json({ error: `Dangerous keyword detected: ${keyword}` });
      }
    }

    if (sql.includes(';')) {
      return res.status(400).json({ error: 'Multiple statements separated by semicolon are not allowed' });
    }
    
    let finalSql = sql;

    const tempPool = getIsolatedPool(config);
    try {
      const paginatedSql = `
        SELECT * FROM (
          ${finalSql}
        ) AS user_query
        LIMIT $1 OFFSET $2
      `;

      const countSql = `
        SELECT COUNT(*) FROM (
          ${finalSql}
        ) AS user_query
      `;

      const [dataRes, countRes] = await Promise.all([
        tempPool.query(paginatedSql, [limit, offset]),
        tempPool.query(countSql)
      ]);

      res.json({ 
        data: dataRes.rows,
        total: parseInt(countRes.rows[0].count),
        limit,
        offset
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    } finally {
      await tempPool.end();
    }
  });


