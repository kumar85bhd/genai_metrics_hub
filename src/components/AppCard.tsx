import React, { useState } from 'react';
import { AppMetrics, Metric } from '../types';
import { ArrowUpRight, ArrowDownRight, Activity, Globe, Loader2, Link2Off, ChevronDown, ChevronRight, Database } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { AppAvailability } from '../hooks/useReachability';

export function AppCard({ app, reachability, defaultExpanded = false }: { app: AppMetrics, reachability?: AppAvailability, defaultExpanded?: boolean }) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const isPositiveGrowth = app.growth_pct !== null && app.growth_pct >= 0;

  // Sort metrics to show the ones with highest values or top 3
  const topMetrics = [...app.metrics]
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  const ReachabilityBadge = () => {
    if (!reachability) return null;
    
    if (reachability.status === 'checking') {
       return (
         <div className="flex items-center space-x-1.5 px-2 py-0.5 bg-slate-800/50 border border-slate-700 rounded-full">
           <Loader2 className="w-3 h-3 text-slate-500 animate-spin" />
           <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wide">Checking</span>
         </div>
       );
    }
    
    if (reachability.status === 'healthy') {
       return (
         <div className="flex items-center space-x-1.5 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full" title={`Response: ${reachability.response_time_ms}ms`}>
           <Globe className="w-3 h-3 text-emerald-400" />
           <span className="text-[10px] font-medium text-emerald-400 uppercase tracking-wide">Reachable</span>
         </div>
       );
    }

    if (reachability.status === 'offline') {
       return (
         <div className="flex items-center space-x-1.5 px-2 py-0.5 bg-rose-500/10 border border-rose-500/20 rounded-full" title={reachability.last_failure_reason}>
           <Link2Off className="w-3 h-3 text-rose-400" />
           <span className="text-[10px] font-medium text-rose-400 uppercase tracking-wide">Offline</span>
         </div>
       );
    }

    return null;
  };

  const StatusIcon = () => {
    if (!app.health) return null;
    const isError = app.health.status === 'failing' || app.health.status === 'degraded';
    const isStale = app.health.status === 'stale';
    
    return (
      <div 
        className={cn("flex items-center space-x-1.5 px-2 py-0.5 border rounded-full",
          isError ? "bg-rose-500/10 border-rose-500/20" :
          isStale ? "bg-indigo-500/10 border-indigo-500/20" :
          "bg-slate-800/50 border-slate-700"
        )}
        title={app.health.last_successful_sync ? `Last sync: ${formatDistanceToNow(parseISO(app.health.last_successful_sync))} ago` : 'Never synced'}
      >
        <Activity className={cn("w-3 h-3", 
          isError ? "text-rose-400" :
          isStale ? "text-indigo-400" :
          "text-slate-500"
        )} />
        <span className={cn("text-[10px] font-medium uppercase tracking-wide",
          isError ? "text-rose-400" :
          isStale ? "text-indigo-400" :
          "text-slate-400"
        )}>
          {app.health.status}
        </span>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-sm hover:shadow-md transition-all group">
      <div className="flex justify-between items-start mb-4 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div>
          <h3 className="font-semibold text-white leading-tight mb-2 group-hover:text-blue-400 transition-colors flex items-center">
            {isExpanded ? <ChevronDown className="w-4 h-4 mr-1 text-slate-500" /> : <ChevronRight className="w-4 h-4 mr-1 text-slate-500" />}
            {app.name}
          </h3>
          <div className="flex space-x-2">
            <StatusIcon />
            <ReachabilityBadge />
          </div>
        </div>
        {app.growth_pct !== null && (
          <div className={cn("flex items-center text-xs font-semibold px-2 py-1 rounded-full border",
            isPositiveGrowth ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20"
          )}>
            {isPositiveGrowth ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
            {Math.abs(app.growth_pct)}%
          </div>
        )}
      </div>

      {isExpanded && (
        <>
          {topMetrics.length === 0 ? (
            <div className="py-8 text-center border-t border-slate-800 mt-2 flex flex-col items-center justify-center bg-slate-950/30 rounded-xl">
              <div className="w-12 h-12 bg-slate-900 border border-slate-800 flex items-center justify-center rounded-2xl mb-4 shadow-sm">
                <Database className="w-5 h-5 text-slate-700" />
              </div>
              <p className="text-sm font-bold text-slate-300 mb-1 uppercase tracking-tight">Signal Loss Detected</p>
              <p className="text-[11px] text-slate-500 max-w-[180px] mx-auto leading-relaxed">
                {app.health?.last_successful_sync ? `Last sync ${formatDistanceToNow(parseISO(app.health.last_successful_sync))} ago. No active telemetry found.` : 'Zero signal history for this provider identity.'}
              </p>
              {reachability?.status === 'offline' && <p className="text-[11px] text-rose-500 font-bold mt-4 flex items-center uppercase tracking-wider"><Link2Off className="w-3.5 h-3.5 mr-1.5" />Provider Unreachable</p>}
            </div>
          ) : (
            <div className="space-y-2 mt-4 border-t border-slate-800 pt-3">
              {topMetrics.map((metric) => (
                <div key={metric.key} className="flex justify-between items-center text-sm py-1 border-b border-slate-800 last:border-0">
                  <span className="text-slate-400 truncate mr-2 font-medium" title={metric.label}>
                    {metric.label}
                  </span>
                  <span className="font-semibold text-slate-200">
                    {metric.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
          
          {app.metrics.length > 3 && (
            <div className="mt-4 pt-3 border-t border-slate-800 p-0 text-center">
              <span className="text-xs text-slate-500 font-medium">+{app.metrics.length - 3} more metrics available</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

