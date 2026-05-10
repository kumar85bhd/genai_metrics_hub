import React, { useState } from 'react';
import { LayoutDashboard, RefreshCw, Activity, Mail, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DashboardHeaderProps {
  onSeedComplete?: () => void;
  currentTab?: string;
}

export function DashboardHeader({ onSeedComplete, currentTab = 'metrics' }: DashboardHeaderProps) {
  const [syncing, setSyncing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string>(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  const handleSync = async () => {
    setSyncing(true);
    try {
      const today = new Date();
      // Sync last 7 days minimally to ensure freshness
      const to = today.toISOString().split('T')[0];
      const from = new Date(today.setDate(today.getDate() - 7)).toISOString().split('T')[0];
      await fetch('/api/hub/metrics/trigger', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to })
      });
      setLastRefresh(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      if (onSeedComplete) onSeedComplete(); 
    } catch (e) {
      console.error(e);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-3 text-white">
            <div className="bg-blue-600 p-2 rounded-xl text-white shadow-sm flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white leading-tight">GenAI Platform</h1>
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center">
                <span>Enterprise Observability</span>
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center space-x-1 pl-6 border-l border-slate-800 h-8">
            <Link
              to="/metrics"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center space-x-2 ${currentTab === 'metrics' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
            >
              <LayoutDashboard size={16} />
              <span>Metrics</span>
            </Link>
            <Link
              to="/litellm"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center space-x-2 ${currentTab === 'litellm' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
            >
              <Activity size={16} />
              <span>LiteLLM</span>
            </Link>
            <Link
              to="/reporting"
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center space-x-2 ${currentTab === 'reporting' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
            >
              <Mail size={16} />
              <span>Reporting</span>
            </Link>
          </div>
        </div>
        
          <div className="flex items-center space-x-2 md:space-x-4 overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
            <button
              onClick={async () => {
                setSyncing(true);
                try {
                  await fetch('/api/hub/metrics/seed', { method: 'POST' });
                  setLastRefresh(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
                  if (onSeedComplete) onSeedComplete();
                } catch (e) {
                  console.error(e);
                } finally {
                  setSyncing(false);
                }
              }}
              disabled={syncing}
              className="px-3 py-1 bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 rounded-lg text-xs font-bold uppercase tracking-wider hover:bg-indigo-600/30 transition-colors"
            >
              Seed Demo
            </button>
            <div className="hidden lg:flex items-center space-x-2 mr-4 px-3 py-1 bg-slate-950 border border-slate-800 rounded-full">
             <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
             <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Prod Env</span>
          </div>

          <div className="flex items-center border-l border-slate-800 pl-4 space-x-3 shrink-0 ml-2">
            <div className="flex flex-col items-end mr-1">
              <span className="text-[9px] text-slate-600 font-bold uppercase tracking-widest leading-none mb-1">Last Signal</span>
              <span className="text-[11px] text-slate-400 font-mono font-bold">{lastRefresh}</span>
            </div>
            
            <button 
              onClick={handleSync}
              disabled={syncing}
              title="Refresh provider integrations"
              className="flex items-center justify-center p-2 bg-slate-800 border border-slate-700 text-slate-400 rounded-lg shadow-sm hover:bg-slate-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-700 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin text-blue-400' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
