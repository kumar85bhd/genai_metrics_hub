import React, { useState } from 'react';
import { AppMetrics } from '../types';
import { ArrowUpRight, ArrowDownRight, ChevronDown, ChevronRight, TrendingUp } from 'lucide-react';
import { cn } from '../lib/utils';
import { TrendLineChart } from './TrendLineChart';

const APP_TREND_METRICS: Record<string, string[]> = {
  'Meeting Assistant': ['meetings_recorded', 'summaries_generated'],
  'Optimus Prime': ['queries_processed', 'fallbacks'],
  'Mind Map': ['pdf_uploaded', 'mindmaps_generated'],
  'Agent Studio': ['agents_created', 'agents_deployed'],
  'Survey Creation': ['survey_requests', 'insights_generated']
};

export function MetricsDetailTable({ apps, from, to }: { apps: AppMetrics[], from: string, to: string }) {
  const [expandedApp, setExpandedApp] = useState<string | null>(apps.length > 0 ? apps[0].name : null);
  const [showTrend, setShowTrend] = useState<Record<string, boolean>>({});

  const toggleApp = (name: string) => {
    setExpandedApp(expandedApp === name ? null : name);
  };

  const toggleTrend = (e: React.MouseEvent, name: string) => {
    e.stopPropagation();
    setShowTrend(prev => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-sm overflow-hidden mb-8">
      <div className="px-6 py-5 border-b border-slate-800">
        <h3 className="text-lg font-semibold text-white">Metrics Detail Breakdown</h3>
      </div>
      
      <div className="divide-y divide-slate-800">
        {apps.map((app) => (
          <div key={app.name} className="flex flex-col">
            <div 
              onClick={() => toggleApp(app.name)}
              className="px-6 py-4 flex items-center justify-between hover:bg-slate-800 transition-colors focus:outline-none w-full cursor-pointer"
              role="button"
              tabIndex={0}
            >
              <div className="flex items-center space-x-3">
                <span className="text-slate-600">
                  {expandedApp === app.name ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                </span>
                <span className="font-semibold text-slate-200">{app.name}</span>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={(e) => toggleTrend(e, app.name)}
                  className={cn(
                    "p-1.5 rounded-lg border transition-all flex items-center space-x-2 text-xs font-semibold",
                    showTrend[app.name] 
                      ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20" 
                      : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200"
                  )}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>{showTrend[app.name] ? 'Hide Trends' : 'View Trends'}</span>
                </button>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {app.metrics.length} metrics
                </div>
              </div>
            </div>
            
            {expandedApp === app.name && (
              <div className="bg-slate-950 border-t border-slate-800 p-6 space-y-6">
                {showTrend[app.name] && APP_TREND_METRICS[app.name] && (
                  <TrendLineChart 
                    appName={app.name} 
                    metrics={APP_TREND_METRICS[app.name]} 
                    from={from}
                    to={to}
                  />
                )}

                <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden shadow-sm">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-slate-800/50 text-slate-500 border-b border-slate-800">
                      <tr>
                        <th className="px-6 py-3 font-semibold uppercase tracking-wider text-xs text-slate-400">Metric</th>
                        <th className="px-6 py-3 font-semibold uppercase tracking-wider text-xs text-slate-400">Type</th>
                        <th className="px-6 py-3 font-semibold uppercase tracking-wider text-xs text-slate-400 text-right">Value</th>
                        <th className="px-6 py-3 font-semibold uppercase tracking-wider text-xs text-slate-400 text-right">Growth</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {app.metrics.map(metric => {
                        const isPositive = metric.growth_pct !== null && metric.growth_pct >= 0;
                        return (
                          <tr key={metric.key} className="hover:bg-slate-800 transition-colors">
                            <td className="px-6 py-4 text-slate-300 font-medium">{metric.label}</td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight bg-slate-800 text-slate-400 border border-slate-700">
                                {metric.type}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right text-white font-bold">{metric.value.toLocaleString()}</td>
                            <td className="px-6 py-4 text-right">
                              {metric.growth_pct !== null ? (
                                <div className={cn("inline-flex items-center space-x-1 font-bold", isPositive ? "text-emerald-400" : "text-rose-400")}>
                                  {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                  <span>{Math.abs(metric.growth_pct)}%</span>
                                </div>
                              ) : (
                                <span className="text-slate-600">-</span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
