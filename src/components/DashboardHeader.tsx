import React, { useState } from 'react';
import { LayoutDashboard, RefreshCw, Clock } from 'lucide-react';

interface DashboardHeaderProps {
  onSeedComplete?: () => void;
  currentPage?: 'dashboard' | 'validation' | 'email';
  onNavigate?: (page: 'dashboard' | 'validation' | 'email') => void;
}

export function DashboardHeader({ onSeedComplete, currentPage = 'dashboard', onNavigate }: DashboardHeaderProps) {
  const [syncing, setSyncing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string>(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  const handleSync = async () => {
    setSyncing(true);
    try {
      const today = new Date();
      // Sync last 7 days minimally to ensure freshness
      const to = today.toISOString().split('T')[0];
      const from = new Date(today.setDate(today.getDate() - 7)).toISOString().split('T')[0];
      await fetch('/api/metrics/trigger', { 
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
        <div className="flex items-center space-x-3">
          <div className="bg-slate-800 p-2 rounded-xl text-white shadow-sm flex items-center justify-center">
            <LayoutDashboard className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-tight">GenAI Metrics Hub</h1>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center">
              <span>Enterprise Observability</span>
              <span className="mx-2 w-1 h-1 bg-slate-700 rounded-full" />
              <span className="text-blue-500 animate-pulse">Live</span>
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 md:space-x-4 overflow-x-auto pb-1 md:pb-0 scrollbar-hide">
          <div className="hidden lg:flex items-center space-x-2 mr-4 px-3 py-1 bg-slate-950 border border-slate-800 rounded-full">
             <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
             <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Prod Env</span>
          </div>

          {onNavigate && (
            <div className="flex items-center space-x-1 shrink-0">
              <button
                onClick={() => onNavigate('dashboard')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${currentPage === 'dashboard' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
              >
                Overview
              </button>
              <button
                onClick={() => onNavigate('validation')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all flex items-center space-x-1.5 ${currentPage === 'validation' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
              >
                Diagnostics
              </button>
              <button
                onClick={() => onNavigate('email')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all flex items-center space-x-1.5 ${currentPage === 'email' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
              >
                Reporting
              </button>
            </div>
          )}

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
