import React, { useState, useEffect } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface TrendMetric {
  date: string;
  value: number;
}

interface TrendLineChartProps {
  appName: string;
  metrics: string[]; // Keys like ['meetings_recorded', 'summaries_generated']
  from: string;
  to: string;
}

export function TrendLineChart({ appName, metrics, from, to }: TrendLineChartProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  useEffect(() => {
    async function fetchTrends() {
      setLoading(true);
      try {
        // Fetch each metric trend in parallel
        const responses = await Promise.all(
          metrics.map(m => fetch(`/api/hub/metrics/trends?from=${from}&to=${to}&app_name=${encodeURIComponent(appName)}&metric_name=${m}`).then(r => r.json()))
        );

        // Pivot data for Recharts: [{ date: '...', metric1: val, metric2: val }]
        const datesMap: Record<string, any> = {};
        
        responses.forEach((results, idx) => {
          const metricKey = metrics[idx];
          results.forEach((r: any) => {
            if (!datesMap[r.date]) {
              datesMap[r.date] = { date: r.date };
            }
            datesMap[r.date][metricKey] = r.value;
          });
        });

        const chartData = Object.values(datesMap).sort((a: any, b: any) => a.date.localeCompare(b.date));
        setData(chartData);
      } catch (err) {
        console.error('Failed to fetch trends', err);
      } finally {
        setLoading(false);
      }
    }

    fetchTrends();
  }, [appName, metrics, from, to]);

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center bg-slate-950 rounded-xl border border-dashed border-slate-800">
        <Loader2 className="w-5 h-5 text-slate-700 animate-spin" />
      </div>
    );
  }

  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];

  return (
    <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-800 mt-4">
      <div className="flex items-center justify-between mb-8">
        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Regional Metrics Trend</h4>
        <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
          {(['daily', 'weekly', 'monthly'] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGranularity(g)}
              className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${
                granularity === g 
                  ? 'bg-slate-800 text-white shadow-lg' 
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" strokeOpacity={0.5} />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
              tickFormatter={(val) => format(parseISO(val), 'MMM dd')}
              dy={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#0f172a', 
                borderRadius: '8px', 
                border: '1px solid #1e293b',
                boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.5)',
                fontSize: '12px',
                color: '#f1f5f9'
              }}
              itemStyle={{ fontSize: '11px', fontWeight: 600 }}
              labelStyle={{ color: '#94a3b8', marginBottom: '4px', fontWeight: 700, fontSize: '10px', textTransform: 'uppercase' }}
              labelFormatter={(label) => format(parseISO(label), 'PPPP')}
            />
            <Legend 
              iconType="circle" 
              wrapperStyle={{ paddingTop: '30px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }} 
            />
            {metrics.map((m, idx) => (
              <Line 
                key={m}
                type="monotone" 
                dataKey={m} 
                stroke={colors[idx % colors.length]} 
                strokeWidth={3}
                dot={{ r: 0 }}
                activeDot={{ r: 6, strokeWidth: 0, fill: colors[idx % colors.length] }}
                animationDuration={1000}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
