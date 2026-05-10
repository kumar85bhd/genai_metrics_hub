import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { AppMetrics } from '../types';

interface AppUsageChartProps {
  apps: AppMetrics[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const isPositive = data.growth !== null && data.growth >= 0;
    
    return (
      <div className="bg-slate-800 p-3 border border-slate-700 shadow-xl rounded-lg">
        <p className="font-semibold text-white mb-1.5">{label}</p>
        <p className="text-xs text-slate-400">
          <span className="font-medium text-slate-300">Total Usage:</span> {data.total.toLocaleString()}
        </p>
        {data.growth !== null && (
          <p className="text-xs mt-1">
            <span className="font-medium text-slate-300">Growth: </span>
            <span className={isPositive ? "text-emerald-400" : "text-rose-400"}>
              {isPositive ? '+' : ''}{data.growth}%
            </span>
          </p>
        )}
      </div>
    );
  }
  return null;
};

export function AppUsageChart({ apps }: AppUsageChartProps) {
  const data = apps
    .map(app => {
      const total = app.metrics.reduce((acc, m) => acc + m.value, 0);
      return {
        name: app.name,
        total,
        growth: app.growth_pct
      };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <div className="bg-slate-900/50 p-8 rounded-2xl border border-slate-800 shadow-sm mb-10 transition-all hover:border-slate-700/50">
      <div className="mb-8 flex flex-col md:flex-row md:items-end md:justify-between space-y-4 md:space-y-0">
        <div>
           <div className="flex items-center space-x-2 mb-2">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] leading-none">Telemetry Flow</h3>
           </div>
           <h3 className="text-xl font-bold text-white tracking-tight leading-none">Application Activity Distribution</h3>
        </div>
        <div className="flex items-center space-x-4 bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
           <div className="text-center">
              <span className="block text-[9px] text-slate-600 font-bold uppercase tracking-widest mb-0.5">Top Performer</span>
              <span className="text-xs font-bold text-slate-300">{data[0]?.name || 'N/A'}</span>
           </div>
        </div>
      </div>
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={data} 
            layout="vertical"
            margin={{ top: 0, right: 30, left: 60, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} vertical={true} stroke="#1e293b" />
            <XAxis 
              type="number"
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
              tickFormatter={(val) => val >= 1000 ? `${(val/1000).toFixed(1)}k` : val}
            />
            <YAxis 
              dataKey="name"
              type="category"
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
              width={140}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#1e293b', opacity: 0.3 }} />
            <Bar dataKey="total" radius={[0, 4, 4, 0]} barSize={28}>
              {
                data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill="#3b82f6" fillOpacity={0.9 - (index * 0.08)} />
                ))
              }
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

