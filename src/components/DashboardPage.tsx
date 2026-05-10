import React, { useState, useMemo } from 'react';
import { format, subDays, startOfWeek, endOfWeek, subMonths, startOfMonth, endOfMonth, addWeeks, addMonths, addDays, formatDistanceToNow } from 'date-fns';
import { useMetrics } from '../hooks/useMetrics';
import { useReachability } from '../hooks/useReachability';
import { DashboardHeader } from './DashboardHeader';
import { GlobalSummary } from './GlobalSummary';
import { FilterToolbar, PeriodFilterType } from './FilterToolbar';
import { AppUsageChart } from './AppUsageChart';
import { AppCard } from './AppCard';
import { MetricsDetailTable } from './MetricsDetailTable';
import { Loader2, Database, ChevronDown, ChevronRight, Info, Clock } from 'lucide-react';

const WeeklyHighlights = ({ highlights }: { highlights: string[] }) => (
  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8">
    <div className="flex items-center space-x-2 mb-4">
      <div className="p-1.5 bg-blue-500/10 rounded-md">
        <Info className="w-4 h-4 text-blue-400" />
      </div>
      <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Operational Highlights</h3>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {highlights.map((h, i) => (
        <div key={i} className="flex items-start space-x-3 p-3 rounded-xl bg-slate-800/40 border border-slate-800/60">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
          <p className="text-sm text-slate-300 leading-relaxed font-medium">{h}</p>
        </div>
      ))}
    </div>
  </div>
);

export default function DashboardPage({ seedCounter }: { seedCounter?: number }) {
  const [periodFilter, setPeriodFilter] = useState<PeriodFilterType>('weekly');
  const [periodOffset, setPeriodOffset] = useState<number>(0);
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(true);

  const handleSelectPeriod = (p: PeriodFilterType) => {
    setPeriodFilter(p);
    setPeriodOffset(0);
  };

  const handleNextPeriod = () => setPeriodOffset(o => Math.min(0, o + 1));
  const handlePrevPeriod = () => setPeriodOffset(o => o - 1);
  
  const { from, to } = useMemo(() => {
    const today = new Date();
    if (periodFilter === 'weekly') {
      const refDate = addWeeks(subDays(today, 7), periodOffset);
      return {
        from: format(startOfWeek(refDate, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
        to: format(endOfWeek(refDate, { weekStartsOn: 1 }), 'yyyy-MM-dd')
      };
    } else if (periodFilter === 'monthly') {
      const refDate = addMonths(subMonths(today, 1), periodOffset);
      return {
        from: format(startOfMonth(refDate), 'yyyy-MM-dd'),
        to: format(endOfMonth(refDate), 'yyyy-MM-dd')
      };
    } else if (periodFilter === 'last90') {
      const refDateEnd = addDays(today, periodOffset * 90);
      const refDateStart = subDays(refDateEnd, 90);
      return {
        from: format(refDateStart, 'yyyy-MM-dd'),
        to: format(refDateEnd, 'yyyy-MM-dd')
      };
    } else {
      // all time - since start of records roughly
      return {
        from: '2020-01-01',
        to: format(today, 'yyyy-MM-dd')
      };
    }
  }, [periodFilter, periodOffset]);

  const { data, loading, error, refetch } = useMetrics(from, to, seedCounter);
  const { availability, loading: reachabilityLoading } = useReachability();
  const [selectedApp, setSelectedApp] = useState<string | null>(null);

  const filteredApps = useMemo(() => {
    if (!data?.apps) return [];
    if (selectedApp) {
      return data.apps.filter(app => app.name === selectedApp);
    }
    return data.apps;
  }, [data, selectedApp]);

  const appNames = useMemo(() => {
    return data?.apps.map(a => a.name) || [];
  }, [data]);

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin mb-4" />
        <p className="text-slate-400 font-medium">Loading Dashboard Data...</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="bg-slate-900 p-8 rounded-2xl border border-rose-500/20 shadow-sm max-w-md w-full text-center">
          <div className="mx-auto w-12 h-12 bg-rose-500/10 rounded-full flex items-center justify-center mb-4">
            <span className="text-rose-400 text-xl font-bold">!</span>
          </div>
          <h2 className="text-lg font-semibold text-white mb-2">Failed to load data</h2>
          <p className="text-slate-400 mb-6 font-medium">{error}</p>
          <button 
            onClick={refetch}
            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-500 transition-colors shadow-lg shadow-blue-600/20"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const hasData = !!data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {hasData && data.summary.total_usage > 0 ? (
        <>
          <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-8 space-y-4 md:space-y-0">
            <div className="space-y-1">
              <h2 className="text-3xl font-bold text-white tracking-tight">Platform Observability</h2>
              <div className="flex items-center text-slate-500 text-xs font-bold space-x-3">
                <span className="flex items-center"><Clock className="w-3.5 h-3.5 mr-1" /> Real-time Telemetry Active</span>
                <span className="w-1 h-1 rounded-full bg-slate-700" />
                <span>Registry: {data.apps.length} Integrated Providers</span>
              </div>
            </div>
            <FilterToolbar 
              dateLabel={periodFilter === 'weekly' ? `${data.period.from} to ${data.period.to} (Week ${data.period.week_no})` : `${data.period.from} to ${data.period.to}`}
              selectedApp={selectedApp}
              onSelectApp={setSelectedApp}
              appNames={appNames}
              period={periodFilter}
              onSelectPeriod={handleSelectPeriod}
              onPrevPeriod={handlePrevPeriod}
              onNextPeriod={handleNextPeriod}
              canGoNext={periodOffset < 0}
            />
          </div>

          {/* 1. KPI Cards */}
          <GlobalSummary 
            totalUsage={data.summary.total_usage} 
            growthPct={data.summary.growth_pct}
            errorRatePct={data.summary.error_rate_pct}
          />

          {/* 2. LARGE Usage Trend Graph */}
          {!selectedApp && data.apps && (
             <AppUsageChart apps={data.apps} />
          )}

          {/* 3. Operational Highlights */}
          {data.highlights && data.highlights.length > 0 && !selectedApp && (
            <WeeklyHighlights highlights={data.highlights} />
          )}

          {/* 4. Provider Health Overview */}
          <div className="mb-10 bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <button 
              onClick={() => setIsOverviewExpanded(!isOverviewExpanded)}
              className="w-full flex items-center justify-between p-6 bg-slate-800/20 hover:bg-slate-800/40 transition-colors border-b border-slate-800"
            >
              <div className="flex items-center space-x-3">
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  {isOverviewExpanded ? <ChevronDown className="w-5 h-5 text-slate-500" /> : <ChevronRight className="w-5 h-5 text-slate-500" />}
                  <span>{selectedApp ? `${selectedApp} Node Status` : 'Provider Fleet Health'}</span>
                </h3>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                  {filteredApps.length} {filteredApps.length === 1 ? 'Provider' : 'Providers'} Tracking
                </span>
              </div>
              <div className="flex -space-x-2">
                 {data.apps.slice(0, 5).map((a, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-slate-800 border-2 border-slate-900 flex items-center justify-center text-[8px] font-bold text-slate-400">
                       {a.name.charAt(0)}
                    </div>
                 ))}
              </div>
            </button>
            
            {isOverviewExpanded && (
              <div className="p-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredApps.map((app) => (
                    <AppCard 
                      key={app.name} 
                      app={app} 
                      reachability={availability[app.name]} 
                    />
                  ))}
                </div>
                {filteredApps.length === 0 && (
                  <div className="py-20 text-center text-slate-600 flex flex-col items-center">
                     <Database className="w-12 h-12 text-slate-800 mb-4" />
                     <p className="font-bold text-sm uppercase tracking-widest">No active signals found.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 5. Metrics Tables */}
          {filteredApps.length > 0 && (
            <div className="pt-4 border-t border-slate-800">
              <div className="mb-6">
                 <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Telemetry Record</h3>
                 <p className="text-sm text-slate-400 font-medium">Granular metrics distribution for integrated LLM environments.</p>
              </div>
              <MetricsDetailTable 
                apps={filteredApps} 
                from={from}
                to={to}
              />
            </div>
          )}
        </>
      ) : (
        hasData && data.summary.total_usage === 0 && (
          <div className="bg-slate-900 p-12 mt-8 rounded-2xl border border-slate-800 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-6 border border-slate-700">
              <Database className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No data recorded</h3>
            <p className="text-slate-500 max-w-sm mb-6 font-medium">There is no metric data for the selected period.</p>
          </div>
        )
      )}
    </div>
  );
}
