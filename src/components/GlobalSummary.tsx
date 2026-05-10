import React from 'react';
import { cn } from '../lib/utils';
import { ArrowUpRight, ArrowDownRight, Activity, Zap, AlertTriangle } from 'lucide-react';

interface GlobalSummaryProps {
  totalUsage: number;
  growthPct: number | null;
  errorRatePct: number;
}

export function GlobalSummary({ totalUsage, growthPct, errorRatePct }: GlobalSummaryProps) {
  const isPositiveGrowth = growthPct !== null && growthPct >= 0;
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
      {/* Total Usage */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-sm transition-all hover:bg-slate-900/80">
        <div className="flex items-center justify-between mb-4">
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Aggregate Volume</span>
           <div className="p-2 bg-blue-600/10 rounded-lg">
             <Activity className="w-4 h-4 text-blue-400" />
           </div>
        </div>
        <div className="flex items-end justify-between">
           <h3 className="text-4xl font-bold text-white tracking-tight">{totalUsage.toLocaleString()}</h3>
           <span className="text-[9px] font-black text-slate-600 uppercase mb-1">Signals / Week</span>
        </div>
      </div>

      {/* Overall Growth */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-sm transition-all hover:bg-slate-900/80">
        <div className="flex items-center justify-between mb-4">
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Platform Velocity</span>
           <div className="p-2 bg-emerald-600/10 rounded-lg">
             <Zap className="w-4 h-4 text-emerald-400" />
           </div>
        </div>
        <div className="flex items-end justify-between">
           <div className="flex items-center space-x-3">
              <h3 className="text-4xl font-bold text-white tracking-tight leading-none">
                {growthPct !== null ? `${Math.abs(growthPct)}%` : 'N/A'}
              </h3>
              {growthPct !== null && (
                <div className={cn("flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border", isPositiveGrowth ? "text-emerald-400 bg-emerald-400/5 border-emerald-400/10" : "text-rose-400 bg-rose-400/5 border-rose-400/10")}>
                  {isPositiveGrowth ? <ArrowUpRight className="w-2.5 h-2.5 mr-1" /> : <ArrowDownRight className="w-2.5 h-2.5 mr-1" />}
                  {isPositiveGrowth ? 'UP' : 'DN'}
                </div>
              )}
           </div>
           <span className="text-[9px] font-black text-slate-600 uppercase mb-1">Net Momentum</span>
        </div>
      </div>

      {/* Error Rate */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 shadow-sm transition-all hover:bg-slate-900/80">
        <div className="flex items-center justify-between mb-4">
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">SDK Stability</span>
           <div className="p-2 bg-rose-600/10 rounded-lg">
             <AlertTriangle className="w-4 h-4 text-rose-400" />
           </div>
        </div>
        <div className="flex items-end justify-between">
           <h3 className="text-4xl font-bold text-white tracking-tight">{errorRatePct.toFixed(2)}%</h3>
           <span className={cn("text-[9px] font-black uppercase mb-1", errorRatePct > 1 ? "text-rose-500" : "text-emerald-500")}>
             {errorRatePct > 1 ? 'Attention' : 'Nominal'}
           </span>
        </div>
      </div>
    </div>
  );
}
