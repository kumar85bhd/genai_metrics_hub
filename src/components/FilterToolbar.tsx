import React from 'react';
import { Calendar, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

export type PeriodFilterType = 'weekly' | 'monthly' | 'last90' | 'alltime';

interface FilterToolbarProps {
  dateLabel: string;
  selectedApp: string | null;
  onSelectApp: (app: string | null) => void;
  appNames: string[];
  period: PeriodFilterType;
  onSelectPeriod: (period: PeriodFilterType) => void;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  canGoNext: boolean;
}

export function FilterToolbar({ dateLabel, selectedApp, onSelectApp, appNames, period, onSelectPeriod, onPrevPeriod, onNextPeriod, canGoNext }: FilterToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between bg-slate-900 px-4 py-3 border border-slate-800 rounded-xl shadow-sm mb-6 space-y-3 sm:space-y-0 text-sm">
      <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-slate-500" />
          <select
            className="border border-slate-800 rounded-md bg-slate-800 text-slate-200 py-1.5 px-3 outline-none focus:ring-2 focus:ring-blue-500/50 font-medium transition-shadow appearance-none"
            value={period}
            onChange={(e) => onSelectPeriod(e.target.value as PeriodFilterType)}
          >
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="last90">Last 90 Days</option>
            <option value="alltime">All Time</option>
          </select>
        </div>
        <div className="hidden sm:block w-px h-5 bg-slate-800" />
        <div className="flex items-center space-x-2">
          {period !== 'alltime' && (
            <button 
              onClick={onPrevPeriod}
              className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-slate-300 transition-colors"
              title="Previous Period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <div className="text-slate-400 font-medium truncate max-w-xs">{dateLabel}</div>
          {period !== 'alltime' && (
            <button 
              onClick={onNextPeriod}
              disabled={!canGoNext}
              className={`p-1 rounded transition-colors ${canGoNext ? 'hover:bg-slate-800 text-slate-500 hover:text-slate-300' : 'text-slate-700 cursor-not-allowed'}`}
              title="Next Period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      
      <div className="flex items-center space-x-2 w-full sm:w-auto">
        <Filter className="w-4 h-4 text-slate-500" />
        <select
          className="w-full sm:w-auto border border-slate-800 rounded-md bg-slate-800 text-slate-200 py-1.5 px-3 outline-none focus:ring-2 focus:ring-blue-500/50 font-medium transition-shadow appearance-none"
          value={selectedApp || ''}
          onChange={(e) => onSelectApp(e.target.value === '' ? null : e.target.value)}
        >
          <option value="">All Applications</option>
          {appNames.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
