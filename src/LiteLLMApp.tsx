import React, { useState, useEffect, useCallback } from 'react';
import { 
  Activity, Clock, AlertCircle, Database, Server, Users, 
  RefreshCw, ArrowUpRight, ArrowDownRight, X, Terminal,
  Table as TableIcon, Play, ChevronRight, ChevronLeft, Search
} from 'lucide-react';
import { 
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { format, subDays } from 'date-fns';

const THEME = {
  bg0: 'transparent', bg1: '#0f172a', bg2: '#1e293b', bg3: '#334155',
  border: '#1e293b', text_primary: '#f8fafc', text_secondary: '#94a3b8',
  accent_blue: '#2563eb', accent_purple: '#8b5cf6', accent_green: '#10b981',
  accent_red: '#ef4444', accent_amber: '#f59e0b', accent_cyan: '#06b6d4',
};

const FONTS = { heading: 'inherit', body: 'inherit', mono: 'ui-monospace, SFMono-Regular, monospace' };

const TABS = [
  { name: 'Overview', icon: Activity }, { name: 'Models', icon: Database },
  { name: 'Teams', icon: Users }, { name: 'Errors', icon: AlertCircle }, 
  { name: 'Logs', icon: Server }, { name: 'DB Query', icon: Terminal },
];

const Card = ({ children, title, subtitle, action, style = {} }: any) => (
  <div style={{ background: THEME.bg1, border: `1px solid ${THEME.border}`, borderRadius: '16px', padding: '24px', display: 'flex', flexDirection: 'column', ...style }}>
    {(title || action) && (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
        <div>
          {title && <h3 style={{ fontSize: '16px', fontWeight: 600, color: THEME.text_primary, margin: 0, fontFamily: FONTS.heading }}>{title}</h3>}
          {subtitle && <p style={{ fontSize: '13px', color: THEME.text_secondary, margin: '4px 0 0 0' }}>{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
    )}
    <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column' }}>{children}</div>
  </div>
);

const MetricValue = ({ label, value, subtext, trend, color = THEME.text_primary }: any) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
    <div style={{ fontSize: '13px', color: THEME.text_secondary, fontWeight: 500 }}>{label}</div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
      <div style={{ fontSize: '32px', fontWeight: 700, color, fontFamily: FONTS.heading, letterSpacing: '-0.02em' }}>{value}</div>
      {trend && (
        <div style={{ display: 'flex', alignItems: 'center', fontSize: '12px', fontWeight: 600, color: trend > 0 ? THEME.accent_green : THEME.accent_red, background: trend > 0 ? `${THEME.accent_green}15` : `${THEME.accent_red}15`, padding: '2px 6px', borderRadius: '4px' }}>
          {trend > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    {subtext && <div style={{ fontSize: '12px', color: THEME.text_secondary }}>{subtext}</div>}
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, borderRadius: '8px', padding: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', color: THEME.text_primary, fontSize: '13px', minWidth: '150px' }}>
        <div style={{ color: THEME.text_secondary, marginBottom: '8px', fontWeight: 500 }}>{label}</div>
        {payload.map((entry: any, index: number) => (
          <div key={index} style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0' }}>
            <span style={{ color: entry.color, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: entry.color }} />
              {entry.name}
            </span>
            <span style={{ fontWeight: 600, fontFamily: FONTS.mono }}>
              {typeof entry.value === 'number' && entry.value % 1 !== 0 ? entry.value.toFixed(2) : entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const SkeletonCard = () => (
  <div style={{ background: THEME.bg1, border: `1px solid ${THEME.border}`, borderRadius: '14px', padding: '20px', flex: 1, minWidth: '200px', height: '120px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
    <div className="animate-pulse" style={{ height: '14px', width: '40%', background: THEME.bg3, borderRadius: '4px' }} />
    <div className="animate-pulse" style={{ height: '32px', width: '70%', background: THEME.bg3, borderRadius: '4px' }} />
    <div className="animate-pulse" style={{ height: '12px', width: '50%', background: THEME.bg3, borderRadius: '4px' }} />
  </div>
);

export function LiteLLMApp() {
  const [isConnected, setIsConnected] = useState(false);
  const [dbStatus, setDbStatus] = useState<'connected' | 'mock' | 'error' | 'pending'>('pending');
  const [dbErrorMsg, setDbErrorMsg] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchProgress, setFetchProgress] = useState('');

  const [timeRange, setTimeRange] = useState('24h');
  const [customStartDate, setCustomStartDate] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [customEndDate, setCustomEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [teamFilter, setTeamFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('Overview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  const [overviewData, setOverviewData] = useState<any>(null);
  const [requestsOverTime, setRequestsOverTime] = useState<any[]>([]);
  const [modelUsage, setModelUsage] = useState<any[]>([]);
  const [teamUsage, setTeamUsage] = useState<any[]>([]);
  const [errorsData, setErrorsData] = useState<any>(null);
  const [throughputData, setThroughputData] = useState<any>(null);
  const [topFailingModels, setTopFailingModels] = useState<any[]>([]);
  const [teamPerformance, setTeamPerformance] = useState<any[]>([]);
  const [modelPerformance, setModelPerformance] = useState<any[]>([]);
  
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [uniqueTeams, setUniqueTeams] = useState<string[]>(['all']);
  const [uniqueModels, setUniqueModels] = useState<string[]>(['all']);

  // --- DB Query Tab State (Isolated) ---
  const [dbQueryConfig, setDbQueryConfig] = useState({
    host: '',
    port: '5432',
    database: '',
    user: '',
    password: '',
    ssl: true
  });
  const [dbQueryStatus, setDbQueryStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected');
  const [dbQueryError, setDbQueryError] = useState<string | null>(null);
  const [dbTables, setDbTables] = useState<string[]>([]);
  const [selectedDbTable, setSelectedDbTable] = useState<any>(null);
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM "LiteLLM_SpendLogs" LIMIT 10');
  const [queryResults, setQueryResults] = useState<any>(null);
  const [isQuerying, setIsQuerying] = useState(false);
  const [queryPage, setQueryPage] = useState(0);
  const [queryLimit, setQueryLimit] = useState(25);

  // --- Logs Advanced Filters ---
  const [logSearch, setLogSearch] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState('all'); // all, success, failure
  const [logMinTokens, setLogMinTokens] = useState('');
  const [logMaxTokens, setLogMaxTokens] = useState('');
  const [excludeZeroTokens, setExcludeZeroTokens] = useState(false);

  // Persistence: Load from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem('dbQueryConfig');
    if (savedConfig) {
      try {
        setDbQueryConfig(JSON.parse(savedConfig));
      } catch (e) {
        console.error('Failed to parse saved DB Query Config', e);
      }
    }
    
    const wasConnected = localStorage.getItem('isDbConnected');
    if (wasConnected === 'true') {
      setIsConnected(true);
    }
  }, []);

  // Save to localStorage when changed
  useEffect(() => {
    localStorage.setItem('dbQueryConfig', JSON.stringify(dbQueryConfig));
  }, [dbQueryConfig]);

  useEffect(() => {
    localStorage.setItem('isDbConnected', isConnected.toString());
  }, [isConnected]);

  const connectDbQuery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setDbQueryStatus('connecting');
    setDbQueryError(null);
    try {
      const res = await fetch('/api/litellm/db-query/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: dbQueryConfig })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to connect');
      
      setDbQueryStatus('connected');
      fetchDbTables();
    } catch (err: any) {
      setDbQueryStatus('error');
      setDbQueryError(err.message);
    }
  };

  const fetchDbTables = async () => {
    try {
      const res = await fetch('/api/litellm/db-query/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: dbQueryConfig })
      });
      const data = await res.json();
      if (data.data) setDbTables(data.data);
    } catch (err) {
      console.error('Failed to fetch tables', err);
    }
  };

  const fetchTableDetails = async (tableName: string) => {
    try {
      const res = await fetch(`/api/litellm/db-query/table/${tableName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: dbQueryConfig })
      });
      const data = await res.json();
      if (data.data) setSelectedDbTable(data.data);
    } catch (err) {
      console.error('Failed to fetch table details', err);
    }
  };

  const executeQuery = async (page = 0) => {
    setIsQuerying(true);
    setDbQueryError(null);
    try {
      const res = await fetch('/api/litellm/db-query/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          config: dbQueryConfig,
          sql: sqlQuery, 
          limit: queryLimit, 
          offset: page * queryLimit 
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Query failed');
      
      setQueryResults(data);
      setQueryPage(page);
    } catch (err: any) {
      setDbQueryError(err.message);
      setQueryResults(null);
    } finally {
      setIsQuerying(false);
    }
  };

  const fetchData = useCallback(async (page = 1) => {
    setIsLoading(true);
    setError(null);
    setIsConnecting(true);
    setFetchProgress('Fetching aggregated data from backend...');

    try {
      const params = new URLSearchParams({ 
        range: timeRange, 
        start_date: customStartDate, 
        end_date: customEndDate, 
        team: teamFilter, 
        model: modelFilter,
        status: logStatusFilter,
        min_tokens: logMinTokens,
        max_tokens: logMaxTokens,
        search: logSearch,
        exclude_zero_tokens: excludeZeroTokens.toString()
      });
      const qs = params.toString();

      const [healthRes, overviewRes, rotRes, muRes, tuRes, errRes, tpRes, tfmRes, reqRes, teamPerfRes, modelPerfRes] = await Promise.all([
        fetch(`/api/litellm/health`).then(r => r.json()),
        fetch(`/api/litellm/metrics/overview?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/requests-over-time?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/model-usage?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/team-usage?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/errors?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/throughput?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/top-failing-models?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/requests/recent?${qs}&page=${page}&limit=50`).then(r => r.json()),
        fetch(`/api/litellm/metrics/team-performance?${qs}`).then(r => r.json()),
        fetch(`/api/litellm/metrics/model-performance?${qs}`).then(r => r.json())
      ]);

      if (healthRes.isUsingMockData) {
        setDbStatus('mock');
        setDbErrorMsg(healthRes.error || 'Using mock data');
      } else if (healthRes.databaseConnected) {
        setDbStatus('connected');
        setDbErrorMsg(null);
      } else {
        setDbStatus('error');
        setDbErrorMsg(healthRes.error || 'Unknown database error');
      }

      if (overviewRes.error) throw new Error(overviewRes.error);

      setOverviewData(overviewRes.data);
      setRequestsOverTime(rotRes.data);
      setModelUsage(muRes.data);
      setTeamUsage(tuRes.data);
      setErrorsData(errRes.data);
      setThroughputData(tpRes.data);
      setTopFailingModels(tfmRes.data);
      setTeamPerformance(teamPerfRes.data);
      setModelPerformance(modelPerfRes.data);
      
      setRecentRequests(reqRes.data);
      setCurrentPage(reqRes.page);
      setTotalPages(reqRes.total_pages);

      if (overviewRes.data.teams) setUniqueTeams(['all', ...overviewRes.data.teams]);
      if (overviewRes.data.models) setUniqueModels(['all', ...overviewRes.data.models]);

      setIsConnected(true);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message.substring(0, 60));
      setIsConnected(false);
    } finally {
      setIsLoading(false);
      setIsConnecting(false);
      setFetchProgress('');
    }
  }, [timeRange, customStartDate, customEndDate, teamFilter, modelFilter, logSearch, logStatusFilter, logMinTokens, logMaxTokens, excludeZeroTokens]);

  useEffect(() => {
    if (isConnected) fetchData(1);
    if (isConnected && dbStatus === 'connected') fetchDbTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange, customStartDate, customEndDate, teamFilter, modelFilter, isConnected, dbStatus, logStatusFilter, logMinTokens, logMaxTokens, logSearch, excludeZeroTokens]);

  const loadMockData = () => fetchData(1);

  const styles = {
    app: { display: 'flex', flexDirection: 'column', height: '100%', background: THEME.bg0, color: THEME.text_primary, fontFamily: FONTS.body, overflow: 'hidden' },
    content: { flex: 1, display: 'flex', flexDirection: 'column' as const, overflow: 'hidden' },
    header: { height: '72px', borderBottom: `1px solid ${THEME.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', background: `${THEME.bg0}cc`, backdropFilter: 'blur(12px)', zIndex: 10, maxWidth: '1280px', margin: '0 auto', width: '100%' },
    headerTitle: { fontSize: '18px', fontWeight: 600, fontFamily: FONTS.heading },
    controls: { display: 'flex', alignItems: 'center', gap: '16px' },
    select: { background: THEME.bg2, border: `1px solid ${THEME.border}`, color: THEME.text_primary, padding: '8px 12px', borderRadius: '8px', fontSize: '13px', outline: 'none', cursor: 'pointer', minWidth: '120px' },
    button: (primary: boolean) => ({ background: primary ? THEME.accent_blue : THEME.bg2, color: THEME.text_primary, border: primary ? 'none' : `1px solid ${THEME.border}`, padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }),
    main: { flex: 1, overflow: 'auto' as const, padding: '32px 16px', maxWidth: '1280px', margin: '0 auto', width: '100%' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px', marginBottom: '24px' },
    table: { width: '100%', borderCollapse: 'collapse' as const, fontSize: '13px' },
    th: { textAlign: 'left' as const, padding: '12px 16px', color: THEME.text_secondary, fontWeight: 500, borderBottom: `1px solid ${THEME.border}`, background: THEME.bg2 },
    td: { padding: '12px 16px', borderBottom: `1px solid ${THEME.border}`, color: THEME.text_primary },
    badge: (type: string) => {
      let bg = THEME.bg3, color = THEME.text_secondary;
      if (type === 'success') { bg = `${THEME.accent_green}15`; color = THEME.accent_green; }
      else if (type === 'error') { bg = `${THEME.accent_red}15`; color = THEME.accent_red; }
      else if (type === 'warning') { bg = `${THEME.accent_amber}15`; color = THEME.accent_amber; }
      return { background: bg, color, padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600, display: 'inline-block' };
    }
  };

  const renderOverview = () => {
    if (isLoading || !overviewData || !errorsData) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
          <Card style={{ height: '400px' }}><div className="animate-pulse" style={{ height: '100%', background: THEME.bg3, borderRadius: '8px' }} /></Card>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          <Card style={{ flex: '1 1 200px' }}>
            <MetricValue label="Total Requests" value={overviewData.total_requests.toLocaleString()} color={THEME.text_primary} />
          </Card>
          <Card style={{ flex: '1 1 200px' }}>
            <MetricValue label="Error Rate" value={`${overviewData.error_rate_pct}%`} subtext={`${overviewData.error_count.toLocaleString()} errors`} color={parseFloat(overviewData.error_rate_pct) > 5 ? THEME.accent_red : THEME.accent_green} />
          </Card>
          <Card style={{ flex: '1 1 200px' }}>
            <MetricValue 
              label="Throughput" 
              value={`${throughputData?.requests_per_hour?.toFixed(1) || '—'}/hr`}
              subtext={`Peak: ${throughputData?.peak_count || '—'} req at ${throughputData?.peak_hour || '—'}`}
              color={THEME.accent_cyan}
            />
          </Card>
          <Card style={{ flex: '1 1 200px' }}>
            <MetricValue label="Total Tokens" value={(overviewData.total_tokens / 1000000).toFixed(2) + 'M'} color={THEME.accent_purple} />
          </Card>
        </div>

        <div style={styles.grid}>
          <Card title="Requests Over Time" style={{ gridColumn: 'span 8', height: '400px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={requestsOverTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={THEME.accent_blue} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={THEME.accent_blue} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorError" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={THEME.accent_red} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={THEME.accent_red} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={THEME.border} vertical={false} />
                  <XAxis dataKey="time" stroke={THEME.text_secondary} fontSize={12} tickLine={false} axisLine={false} minTickGap={30} />
                  <YAxis stroke={THEME.text_secondary} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => v >= 1000 ? `${(v/1000).toFixed(1)}k` : v} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="success" name="Success" stroke={THEME.accent_blue} strokeWidth={2} fillOpacity={1} fill="url(#colorSuccess)" />
                  <Area type="monotone" dataKey="errors" name="Errors" stroke={THEME.accent_red} strokeWidth={2} fillOpacity={1} fill="url(#colorError)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Model Usage" style={{ gridColumn: 'span 4', height: '400px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={modelUsage} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                    {modelUsage.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={[THEME.accent_blue, THEME.accent_purple, THEME.accent_cyan, THEME.accent_green, THEME.accent_amber][index % 5]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px', overflowY: 'auto', maxHeight: '140px' }}>
              {modelUsage.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: [THEME.accent_blue, THEME.accent_purple, THEME.accent_cyan, THEME.accent_green, THEME.accent_amber][i % 5] }} />
                    <span style={{ color: THEME.text_secondary }}>{m.name}</span>
                  </div>
                  <span style={{ fontWeight: 600 }}>{m.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div style={styles.grid}>
          <Card title="Team Request Volume" style={{ gridColumn: 'span 12', height: '350px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teamUsage} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={THEME.border} horizontal={false} />
                  <XAxis type="number" stroke={THEME.text_secondary} fontSize={12} />
                  <YAxis dataKey="name" type="category" stroke={THEME.text_secondary} fontSize={12} width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Requests" fill={THEME.accent_cyan} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div style={styles.grid}>
          <Card title="Errors by Type" style={{ gridColumn: 'span 4', height: '350px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={errorsData?.by_type || []} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="count" nameKey="error_type">
                    {(errorsData?.by_type || []).map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={[THEME.accent_red, THEME.accent_amber, THEME.accent_purple, THEME.accent_blue][index % 4]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Top Failing Models" style={{ gridColumn: 'span 8', height: '350px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topFailingModels} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={THEME.border} horizontal={false} />
                  <XAxis type="number" stroke={THEME.text_secondary} fontSize={12} />
                  <YAxis dataKey="model" type="category" stroke={THEME.text_secondary} fontSize={12} width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="error_rate" name="Error Rate %" fill={THEME.accent_red} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderModels = () => {
    if (isLoading || !modelPerformance) return <div style={{ padding: '40px', textAlign: 'center', color: THEME.text_secondary }}>Loading model data...</div>;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Card title="Model Performance Details">
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Model</th>
                <th style={styles.th}>Requests</th>
                <th style={styles.th}>Errors</th>
                <th style={styles.th}>Error Rate</th>
              </tr>
            </thead>
            <tbody>
              {modelPerformance.map((model, i) => (
                <tr key={i}>
                  <td style={styles.td}>{model.model}</td>
                  <td style={styles.td}>{model.requests?.toLocaleString()}</td>
                  <td style={styles.td}>{model.errors?.toLocaleString()}</td>
                  <td style={styles.td}><span style={{ color: parseFloat(model.error_rate) > 5 ? THEME.accent_red : THEME.text_primary }}>{model.error_rate}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  };

  const renderTeams = () => {
    if (isLoading || !teamPerformance) return <div style={{ padding: '40px', textAlign: 'center', color: THEME.text_secondary }}>Loading team data...</div>;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <Card title="Team Performance Details">
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Team</th>
                <th style={styles.th}>Requests</th>
                <th style={styles.th}>Errors</th>
                <th style={styles.th}>Error Rate</th>
              </tr>
            </thead>
            <tbody>
              {teamPerformance.map((team, i) => (
                <tr key={i}>
                  <td style={styles.td}>{team.team}</td>
                  <td style={styles.td}>{team.requests?.toLocaleString()}</td>
                  <td style={styles.td}>{team.errors?.toLocaleString()}</td>
                  <td style={styles.td}><span style={{ color: parseFloat(team.error_rate) > 5 ? THEME.accent_red : THEME.text_primary }}>{team.error_rate}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  };

  const renderFilterCard = () => (
    <Card title="Query Filters">
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: THEME.text_secondary }}>Global Search</label>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: THEME.text_secondary }} />
            <input 
              type="text" 
              value={logSearch} 
              onChange={e => setLogSearch(e.target.value)} 
              placeholder="Request ID, Model..." 
              style={{ ...styles.select, paddingLeft: '34px', width: '220px' }} 
            />
          </div>
        </div>
        
        {activeTab !== 'Errors' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: THEME.text_secondary }}>Status</label>
            <select value={logStatusFilter} onChange={e => setLogStatusFilter(e.target.value)} style={{ ...styles.select, width: '130px' }}>
              <option value="all">All Status</option>
              <option value="success">Success Only</option>
              <option value="failure">Failure Only</option>
            </select>
          </div>
        )}

        {activeTab === 'Logs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: THEME.text_secondary }}>Token Range</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input 
                type="number" 
                value={logMinTokens} 
                onChange={e => setLogMinTokens(e.target.value)} 
                placeholder="Min" 
                style={{ ...styles.select, width: '80px', minWidth: 'unset' }} 
              />
              <span style={{ color: THEME.text_secondary }}>-</span>
              <input 
                type="number" 
                value={logMaxTokens} 
                onChange={e => setLogMaxTokens(e.target.value)} 
                placeholder="Max" 
                style={{ ...styles.select, width: '80px', minWidth: 'unset' }} 
              />
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', fontWeight: 600, color: THEME.text_secondary }}>Custom Date Range</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input 
              type="date" 
              value={customStartDate} 
              onChange={e => { setCustomStartDate(e.target.value); setTimeRange('custom'); }} 
              style={{ ...styles.select, width: '135px', minWidth: 'unset' }} 
            />
            <span style={{ color: THEME.text_secondary }}>to</span>
            <input 
              type="date" 
              value={customEndDate} 
              onChange={e => { setCustomEndDate(e.target.value); setTimeRange('custom'); }} 
              style={{ ...styles.select, width: '135px', minWidth: 'unset' }} 
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <input 
            type="checkbox" 
            id="excludeZero" 
            checked={excludeZeroTokens} 
            onChange={e => setExcludeZeroTokens(e.target.checked)} 
            style={{ width: '16px', height: '16px', cursor: 'pointer' }}
          />
          <label htmlFor="excludeZero" style={{ fontSize: '13px', cursor: 'pointer', fontWeight: 500 }}>Exclude 0 token requests</label>
        </div>

        <button 
          onClick={() => {
            setLogSearch('');
            setLogStatusFilter('all');
            setLogMinTokens('');
            setLogMaxTokens('');
            setTimeRange('24h');
            setTeamFilter('all');
            setModelFilter('all');
            setExcludeZeroTokens(false);
          }}
          style={{ ...styles.button(false), height: '38px' }}
          title="Clear all filters"
        >
          Reset Filters
        </button>
      </div>
    </Card>
  );

  const renderErrors = () => {
    if (isLoading || !errorsData) return <div style={{ padding: '40px', textAlign: 'center', color: THEME.text_secondary }}>Loading error data...</div>;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {renderFilterCard()}
        <div style={styles.grid}>
          <Card title="Errors by Team" style={{ gridColumn: 'span 4', height: '350px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={errorsData?.by_type || []} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="count" nameKey="error_type">
                    {(errorsData?.by_type || []).map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={[THEME.accent_red, THEME.accent_amber, THEME.accent_purple, THEME.accent_blue, THEME.accent_cyan][index % 5]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Top Failing Models" style={{ gridColumn: 'span 8', height: '350px' }}>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topFailingModels} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={THEME.border} horizontal={false} />
                  <XAxis type="number" stroke={THEME.text_secondary} fontSize={12} />
                  <YAxis dataKey="model" type="category" stroke={THEME.text_secondary} fontSize={12} width={100} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="error_rate" name="Error Rate %" fill={THEME.accent_red} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card title="Recent Failures">
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Time</th>
                  <th style={styles.th}>Model</th>
                  <th style={styles.th}>Team</th>
                  <th style={styles.th}>Error Snippet</th>
                </tr>
              </thead>
              <tbody>
                {(errorsData?.recent_failures || []).map((log: any, i: number) => (
                  <tr key={i} onClick={() => setSelectedLog(log)} style={{ cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.background = THEME.bg2} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                    <td style={styles.td}>{new Date(log.timestamp).toLocaleString()}</td>
                    <td style={styles.td}>{log?.model || 'Unknown'}</td>
                    <td style={styles.td}>{log?.team || 'Unassigned'}</td>
                    <td style={styles.td}>
                      <div style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: THEME.accent_red, fontFamily: FONTS.mono, fontSize: '11px' }}>
                        {log.raw?.status || 'Error'}
                      </div>
                    </td>
                  </tr>
                ))}
                {(errorsData?.recent_failures || []).length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ ...styles.td, textAlign: 'center', color: THEME.text_secondary, padding: '40px' }}>No matching errors found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderLogs = () => {
    if (isLoading && recentRequests.length === 0) return <div style={{ padding: '40px', textAlign: 'center', color: THEME.text_secondary }}>Loading logs...</div>;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {renderFilterCard()}

        <Card title="Recent Requests" action={
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: THEME.text_secondary }}>Page {currentPage} of {totalPages}</span>
            <button onClick={() => fetchData(Math.max(1, currentPage - 1))} disabled={currentPage === 1} style={{ ...styles.button(false), padding: '4px 8px' }}>Prev</button>
            <button onClick={() => fetchData(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages} style={{ ...styles.button(false), padding: '4px 8px' }}>Next</button>
          </div>
        }>
          <div style={{ overflowX: 'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Time</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Model</th>
                  <th style={styles.th}>Team</th>
                  <th style={styles.th}>Tokens</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map((log, i) => (
                  <tr key={i} onClick={() => setSelectedLog(log)} style={{ cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.background = THEME.bg2} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                    <td style={styles.td}>{new Date(log.timestamp).toLocaleString()}</td>
                    <td style={styles.td}><span style={styles.badge(log.is_error ? 'error' : 'success')}>{log.is_error ? 'Failure' : 'Success'}</span></td>
                    <td style={styles.td}>{log?.model || 'Unknown'}</td>
                    <td style={styles.td}>{log?.team || 'Unassigned'}</td>
                    <td style={styles.td}>{log?.tokens?.toLocaleString() || 0}</td>
                  </tr>
                ))}
                {recentRequests.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ ...styles.td, textAlign: 'center', color: THEME.text_secondary, padding: '40px' }}>No logs found matching your filters</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderDbQuery = () => {
    if (dbQueryStatus !== 'connected') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '500px', background: THEME.bg1, borderRadius: '16px', border: `1px solid ${THEME.border}`, padding: '40px' }}>
          <div style={{ width: '100%', maxWidth: '450px' }}>
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <Database size={48} style={{ color: THEME.accent_blue, marginBottom: '16px' }} />
              <h2 style={{ fontSize: '24px', color: THEME.text_primary, margin: '0 0 8px 0' }}>Connect to Database</h2>
              <p style={{ color: THEME.text_secondary, fontSize: '14px' }}>Enter your PostgreSQL credentials to explore the database.</p>
            </div>

            <form onSubmit={connectDbQuery} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', color: THEME.text_secondary, fontWeight: 600 }}>Host</label>
                  <input 
                    type="text" 
                    value={dbQueryConfig.host} 
                    onChange={(e) => setDbQueryConfig({...dbQueryConfig, host: e.target.value})}
                    placeholder="localhost"
                    required
                    style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, borderRadius: '8px', padding: '10px 12px', color: THEME.text_primary, fontSize: '14px' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '12px', color: THEME.text_secondary, fontWeight: 600 }}>Port</label>
                  <input 
                    type="text" 
                    value={dbQueryConfig.port} 
                    onChange={(e) => setDbQueryConfig({...dbQueryConfig, port: e.target.value})}
                    placeholder="5432"
                    required
                    style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, borderRadius: '8px', padding: '10px 12px', color: THEME.text_primary, fontSize: '14px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', color: THEME.text_secondary, fontWeight: 600 }}>Database Name</label>
                <input 
                  type="text" 
                  value={dbQueryConfig.database} 
                  onChange={(e) => setDbQueryConfig({...dbQueryConfig, database: e.target.value})}
                  placeholder="postgres"
                  required
                  style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, borderRadius: '8px', padding: '10px 12px', color: THEME.text_primary, fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', color: THEME.text_secondary, fontWeight: 600 }}>Username</label>
                <input 
                  type="text" 
                  value={dbQueryConfig.user} 
                  onChange={(e) => setDbQueryConfig({...dbQueryConfig, user: e.target.value})}
                  placeholder="postgres"
                  required
                  style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, borderRadius: '8px', padding: '10px 12px', color: THEME.text_primary, fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '12px', color: THEME.text_secondary, fontWeight: 600 }}>Password</label>
                <input 
                  type="password" 
                  value={dbQueryConfig.password} 
                  onChange={(e) => setDbQueryConfig({...dbQueryConfig, password: e.target.value})}
                  placeholder="••••••••"
                  style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, borderRadius: '8px', padding: '10px 12px', color: THEME.text_primary, fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                <input 
                  type="checkbox" 
                  id="ssl-toggle"
                  checked={dbQueryConfig.ssl} 
                  onChange={(e) => setDbQueryConfig({...dbQueryConfig, ssl: e.target.checked})}
                  style={{ cursor: 'pointer' }}
                />
                <label htmlFor="ssl-toggle" style={{ fontSize: '14px', color: THEME.text_primary, cursor: 'pointer' }}>Enable SSL (Required for some cloud databases)</label>
              </div>

              {dbQueryError && (
                <div style={{ color: THEME.accent_red, fontSize: '13px', background: `${THEME.accent_red}15`, padding: '12px', borderRadius: '8px', border: `1px solid ${THEME.accent_red}30` }}>
                  {dbQueryError}
                </div>
              )}

              <button 
                type="submit" 
                disabled={dbQueryStatus === 'connecting'}
                style={{ 
                  background: THEME.accent_blue, 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px', 
                  padding: '12px', 
                  fontSize: '15px', 
                  fontWeight: 600, 
                  cursor: 'pointer',
                  marginTop: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {dbQueryStatus === 'connecting' ? <RefreshCw size={18} className="animate-spin" /> : <Database size={18} />}
                {dbQueryStatus === 'connecting' ? 'Connecting...' : 'Connect to Database'}
              </button>
            </form>
          </div>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', gap: '24px', height: 'calc(100vh - 180px)' }}>
        {/* Left Sidebar: Tables */}
        <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card 
            title="Database Tables" 
            style={{ flex: 1, overflow: 'hidden' }}
            extra={
              <button onClick={() => setDbQueryStatus('disconnected')} style={{ background: 'transparent', border: 'none', color: THEME.text_secondary, cursor: 'pointer', fontSize: '12px' }}>Disconnect</button>
            }
          >
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {dbTables.map(table => (
                <div 
                  key={table} 
                  onClick={() => fetchTableDetails(table)}
                  style={{ 
                    padding: '10px 12px', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: selectedDbTable?.name === table ? THEME.bg3 : 'transparent',
                    color: selectedDbTable?.name === table ? THEME.text_primary : THEME.text_secondary,
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => !selectedDbTable || selectedDbTable.name !== table ? e.currentTarget.style.background = THEME.bg2 : null}
                  onMouseOut={(e) => !selectedDbTable || selectedDbTable.name !== table ? e.currentTarget.style.background = 'transparent' : null}
                >
                  <TableIcon size={14} />
                  {table}
                </div>
              ))}
            </div>
          </Card>

          {selectedDbTable && (
            <Card title="Table Details" style={{ flex: 1.5, overflow: 'hidden' }}>
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '12px', color: THEME.text_secondary }}>Estimated Rows</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: THEME.accent_blue }}>{selectedDbTable.rowCount.toLocaleString()}</div>
              </div>
              <div style={{ fontSize: '12px', color: THEME.text_secondary, marginBottom: '8px' }}>Columns</div>
              <div style={{ overflowY: 'auto', flex: 1 }}>
                <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '4px', borderBottom: `1px solid ${THEME.border}`, color: THEME.text_secondary }}>Name</th>
                      <th style={{ textAlign: 'left', padding: '4px', borderBottom: `1px solid ${THEME.border}`, color: THEME.text_secondary }}>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDbTable.columns.map((col: any) => (
                      <tr key={col.column_name}>
                        <td style={{ padding: '4px', borderBottom: `1px solid ${THEME.border}`, fontFamily: FONTS.mono }}>{col.column_name}</td>
                        <td style={{ padding: '4px', borderBottom: `1px solid ${THEME.border}`, color: THEME.text_secondary }}>{col.data_type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        {/* Right Area: Query Editor & Results */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '24px', minWidth: 0 }}>
          <Card title="SQL Query Editor" action={
            <button 
              onClick={() => executeQuery(0)} 
              disabled={isQuerying}
              style={{ ...styles.button(true), padding: '6px 16px' }}
            >
              {isQuerying ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
              Run Query
            </button>
          }>
            <textarea 
              value={sqlQuery}
              onChange={e => setSqlQuery(e.target.value)}
              style={{ 
                width: '100%', 
                height: '120px', 
                background: THEME.bg0, 
                border: `1px solid ${THEME.border}`, 
                borderRadius: '8px', 
                color: THEME.accent_cyan, 
                fontFamily: FONTS.mono, 
                fontSize: '13px', 
                padding: '12px', 
                outline: 'none',
                resize: 'none'
              }}
              placeholder="Enter SELECT or WITH query..."
            />
            {dbQueryError && (
              <div style={{ marginTop: '12px', padding: '12px', background: `${THEME.accent_red}15`, border: `1px solid ${THEME.accent_red}40`, borderRadius: '8px', color: THEME.accent_red, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} />
                {dbQueryError}
              </div>
            )}
          </Card>

          <Card 
            title="Query Results" 
            style={{ flex: 1, overflow: 'hidden' }}
            action={queryResults && (
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <div style={{ fontSize: '12px', color: THEME.text_secondary }}>
                  {queryResults.total.toLocaleString()} results
                </div>
                <select 
                  value={queryLimit} 
                  onChange={e => setQueryLimit(parseInt(e.target.value))}
                  style={{ ...styles.select, minWidth: '80px', padding: '4px 8px' }}
                >
                  {[10, 25, 50, 100].map(l => <option key={l} value={l}>{l} rows</option>)}
                </select>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button 
                    onClick={() => executeQuery(queryPage - 1)} 
                    disabled={queryPage === 0 || isQuerying}
                    style={{ ...styles.button(false), padding: '4px' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    onClick={() => executeQuery(queryPage + 1)} 
                    disabled={(queryPage + 1) * queryLimit >= queryResults.total || isQuerying}
                    style={{ ...styles.button(false), padding: '4px' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          >
            {!queryResults ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: THEME.text_secondary, gap: '12px' }}>
                <Search size={32} style={{ opacity: 0.3 }} />
                <p style={{ fontSize: '14px' }}>Run a query to see results</p>
              </div>
            ) : queryResults.data.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: THEME.text_secondary }}>
                <p>No results found</p>
              </div>
            ) : (
              <div style={{ overflow: 'auto', flex: 1, width: '100%' }}>
                <table style={{ ...styles.table, width: 'max-content', minWidth: '100%', tableLayout: 'fixed' }}>
                  <thead style={{ position: 'sticky', top: 0, zIndex: 1, background: THEME.bg2 }}>
                    <tr>
                      {Object.keys(queryResults.data[0]).map(key => (
                        <th key={key} style={{ ...styles.th, width: '200px', maxWidth: '300px' }}>{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {queryResults.data.map((row: any, i: number) => (
                      <tr key={i}>
                        {Object.values(row).map((val: any, j: number) => (
                          <td key={j} style={{ ...styles.td, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }} title={String(val)}>
                            {val === null ? <span style={{ color: THEME.text_secondary, fontStyle: 'italic' }}>null</span> : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    );
  };

  return (
    <div style={styles.app}>
      {/* Module Navigation */}
      <div className="border-b border-slate-800 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-12">
            <div className="flex items-center space-x-6 h-full">
              {TABS.map(tab => (
                <div 
                  key={tab.name} 
                  onClick={() => setActiveTab(tab.name)} 
                  className={`flex items-center space-x-2 h-full border-b-2 transition-colors cursor-pointer ${activeTab === tab.name ? 'border-blue-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
                >
                  <tab.icon size={14} />
                  <span className="text-sm font-medium">{tab.name}</span>
                </div>
              ))}
            </div>
            
            <div className="flex items-center space-x-4">
              {isConnected ? (
                <div className="flex items-center space-x-3">
                  {dbStatus === 'connected' && (
                    <div className="flex items-center space-x-1.5 text-xs text-emerald-500">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,1)]" />
                      <span>Live DB</span>
                    </div>
                  )}
                  {dbStatus === 'mock' && (
                    <div className="flex items-center space-x-1.5 text-xs text-amber-500">
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,1)]" />
                      <span>Mock DB</span>
                    </div>
                  )}
                  {dbStatus === 'error' && (
                    <div className="flex items-center space-x-1.5 text-xs text-rose-500" title={dbErrorMsg || ''}>
                      <div className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,1)]" />
                      <span>DB Error</span>
                    </div>
                  )}
                  <button onClick={() => fetchData(1)} className="text-slate-400 hover:text-white transition-colors" title={lastUpdated ? `Updated: ${format(lastUpdated, 'HH:mm:ss')}` : 'Refresh'}>
                    <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  {error && <span className="text-xs text-rose-400">{error}</span>}
                  <button onClick={loadMockData} disabled={isConnecting} className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded transition-colors disabled:opacity-50">
                    {isConnecting ? 'Connecting...' : 'Connect'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={styles.content}>
        <div style={styles.header}>
          <div style={styles.headerTitle}>{activeTab}</div>
          {activeTab !== 'DB Query' && (
            <div style={styles.controls}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: THEME.bg2, padding: '4px', borderRadius: '8px', border: `1px solid ${THEME.border}` }}>
                {['24h', '7d', '30d', 'custom'].map(r => (
                  <button key={r} onClick={() => setTimeRange(r)} style={{ background: timeRange === r ? THEME.bg3 : 'transparent', color: timeRange === r ? THEME.text_primary : THEME.text_secondary, border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s' }}>
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
              
              {timeRange === 'custom' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input type="date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} style={styles.select} />
                  <span style={{ color: THEME.text_secondary }}>to</span>
                  <input type="date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} style={styles.select} />
                </div>
              )}

              <select value={teamFilter} onChange={e => setTeamFilter(e.target.value)} style={styles.select}>
                {uniqueTeams.map(t => <option key={t} value={t}>{t === 'all' ? 'All Teams' : t}</option>)}
              </select>
              
              <select value={modelFilter} onChange={e => setModelFilter(e.target.value)} style={styles.select}>
                {uniqueModels.map(m => <option key={m} value={m}>{m === 'all' ? 'All Models' : m}</option>)}
              </select>
            </div>
          )}
        </div>

        <div style={styles.main}>
          {activeTab === 'DB Query' ? (
            renderDbQuery()
          ) : !isConnected && !isConnecting ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: THEME.text_secondary, gap: '16px' }}>
              <Database size={48} style={{ opacity: 0.5 }} />
              <h2 style={{ fontSize: '20px', color: THEME.text_primary, margin: 0 }}>Not Connected to Production DB</h2>
              <p style={{ maxWidth: '400px', textAlign: 'center', lineHeight: 1.5 }}>
                Click <strong>"Connect"</strong> in the top right to load demo fallback data, or enter a real PostgreSQL connection in the DB Query tab.
              </p>
            </div>
          ) : isConnecting && !overviewData ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: THEME.text_secondary, gap: '16px' }}>
              <RefreshCw size={32} className="animate-spin" style={{ color: THEME.accent_blue }} />
              <p>{fetchProgress}</p>
            </div>
          ) : (
            <>
              {activeTab === 'Overview' && renderOverview()}
              {activeTab === 'Models' && renderModels()}
              {activeTab === 'Teams' && renderTeams()}
              {activeTab === 'Errors' && renderErrors()}
              {activeTab === 'Logs' && renderLogs()}
            </>
          )}
        </div>
      </div>

      {/* Log Detail Drawer & Backdrop */}
      {selectedLog && (
        <>
          <div 
            onClick={() => setSelectedLog(null)}
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', zIndex: 999 }} 
          />
          <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '600px', background: THEME.bg1, borderLeft: `1px solid ${THEME.border}`, boxShadow: '-10px 0 30px rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', flexDirection: 'column', animation: 'slideIn 0.3s ease-out' }}>
            <div style={{ padding: '24px', borderBottom: `1px solid ${THEME.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontFamily: FONTS.heading }}>Request Details</h2>
              <button 
                onClick={() => setSelectedLog(null)} 
                style={{ background: THEME.bg2, border: `1px solid ${THEME.border}`, color: THEME.text_secondary, cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '32px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <span style={styles.badge(selectedLog.is_error ? 'error' : 'success')}>{selectedLog.is_error ? 'Failure' : 'Success'}</span>
                <span style={styles.badge('default')}>{selectedLog.model}</span>
                <span style={{ fontSize: '12px', color: THEME.text_secondary, display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> {selectedLog.request_id}
                </span>
              </div>
              
              <div>
                <h3 style={{ fontSize: '14px', color: THEME.text_secondary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px', fontWeight: 700 }}>Overview</h3>
                <div style={{ background: THEME.bg2, borderRadius: '12px', border: `1px solid ${THEME.border}`, padding: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div><div style={{ fontSize: '11px', color: THEME.text_secondary, textTransform: 'uppercase', marginBottom: '4px' }}>Time</div><div style={{ fontSize: '14px', fontWeight: 500 }}>{new Date(selectedLog.timestamp).toLocaleString()}</div></div>
                  <div><div style={{ fontSize: '11px', color: THEME.text_secondary, textTransform: 'uppercase', marginBottom: '4px' }}>Team</div><div style={{ fontSize: '14px', fontWeight: 500 }}>{selectedLog.team}</div></div>
                  <div><div style={{ fontSize: '11px', color: THEME.text_secondary, textTransform: 'uppercase', marginBottom: '4px' }}>Total Tokens</div><div style={{ fontSize: '14px', fontWeight: 500 }}>{selectedLog.tokens?.toLocaleString()}</div></div>
                  {selectedLog.is_error && <div><div style={{ fontSize: '11px', color: THEME.text_secondary, textTransform: 'uppercase', marginBottom: '4px' }}>Status</div><div style={{ fontSize: '14px', color: THEME.accent_red, fontWeight: 600 }}>Failure</div></div>}
                </div>
              </div>

              {selectedLog.is_error && selectedLog.raw?.status && (
                <div>
                  <h3 style={{ fontSize: '14px', color: THEME.text_secondary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px', fontWeight: 700 }}>Error Details</h3>
                  <div style={{ background: `${THEME.accent_red}08`, border: `1px solid ${THEME.accent_red}30`, borderRadius: '12px', padding: '20px', color: THEME.accent_red, fontFamily: FONTS.mono, fontSize: '13px', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                    {selectedLog.raw.status}
                  </div>
                </div>
              )}

              <div>
                <h3 style={{ fontSize: '14px', color: THEME.text_secondary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px', fontWeight: 700 }}>Full Raw Metadata</h3>
                <div style={{ background: THEME.bg0, border: `1px solid ${THEME.border}`, borderRadius: '12px', padding: '20px', overflowX: 'auto' }}>
                  <pre style={{ margin: 0, fontFamily: FONTS.mono, fontSize: '12px', color: THEME.accent_cyan, lineHeight: 1.5 }}>
                    {JSON.stringify(selectedLog.raw || selectedLog, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
          <style>{`
            @keyframes slideIn {
              from { transform: translateX(100%); }
              to { transform: translateX(0); }
            }
          `}</style>
        </>
      )}
    </div>
  );
}
