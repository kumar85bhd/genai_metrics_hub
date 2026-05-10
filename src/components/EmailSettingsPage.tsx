import React, { useState, useEffect } from 'react';
import { Mail, Save, Play, CheckCircle, XCircle, ChevronRight, ChevronDown, Clock, Hash, Activity } from 'lucide-react';
import axios from 'axios';
import { cn } from '../lib/utils';
import { EmailConfig } from '../../services/EmailReporter';

const PLACEHOLDERS = [
  '{{report_period}}',
  '{{top_application}}',
  '{{usage_growth}}',
  '{{error_rate}}',
  '{{avg_latency}}',
  '{{est_cost}}',
  '{{active_apps}}',
  '{{provider_health}}',
  '{{generated_at}}'
];

export function EmailSettingsPage() {
  const [config, setConfig] = useState<EmailConfig | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'config' | 'history'>('config');

  const fetchData = async () => {
    try {
      const [configRes, historyRes] = await Promise.all([
        axios.get('/api/hub/metrics/email/config'),
        axios.get('/api/hub/metrics/email/history')
      ]);
      setConfig(configRes.data);
      setHistory(historyRes.data);
    } catch (e) {
      console.error('Failed to load email data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      await axios.post('/api/hub/metrics/email/config', config);
      setSuccess('Configuration archived successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Failed to persist configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setSuccess(null);
    setError(null);
    try {
      await axios.post('/api/hub/metrics/email/send-test');
      setSuccess('Test dispatch successful');
      fetchData(); 
      setTimeout(() => setSuccess(null), 3000);
    } catch (e: any) {
      setError(e.response?.data?.error || 'Dispatch failure');
    } finally {
      setTesting(false);
    }
  };

  const updateRecipients = (val: string) => {
    if (!config) return;
    setConfig({
      ...config,
      recipients: val.split(',').map(s => s.trim()).filter(Boolean)
    });
  };

  const renderEmailPreview = () => {
    if (!config) return null;
    
    const mockData: Record<string, string> = {
      '{{report_period}}': 'May 2 - May 9, 2026',
      '{{top_application}}': 'Internal Support AI',
      '{{usage_growth}}': '+18.4%',
      '{{error_rate}}': '0.04%',
      '{{avg_latency}}': '742ms',
      '{{est_cost}}': '$1,240.50',
      '{{active_apps}}': '12',
      '{{provider_health}}': 'All providers nominal (100% uptime)',
      '{{generated_at}}': new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()
    };

    const substitute = (text: string) => {
      let result = text || "";
      Object.entries(mockData).forEach(([tag, val]) => {
        result = result.split(tag).join(val);
      });
      return result;
    };

    const header = substitute(config.headerText);
    const footer = substitute(config.footerText);

    return (
      <div className="bg-[#f1f5f9] border border-slate-200 rounded-xl overflow-hidden flex flex-col font-sans shadow-lg max-h-[800px]">
        {/* Mock Client Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Internal Platform Telemetry</span>
            <div className="flex space-x-1">
              <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
              <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
            </div>
          </div>
          <div className="space-y-0.5 text-[11px]">
            <div className="text-slate-500"><span className="font-bold text-slate-800">From:</span> GenAI Hub &lt;ops@internal.platform.com&gt;</div>
            <div className="text-slate-500"><span className="font-bold text-slate-800">To:</span> {config.recipients.join(', ') || 'ops-team@enterprise.com'}</div>
            <div className="text-slate-900 font-bold">[OPS] Weekly GenAI Operational Summary</div>
          </div>
        </div>

        {/* Email Body Preview */}
        <div className="flex-1 p-6 overflow-y-auto bg-[#f8fafc]">
           <div className="max-w-lg mx-auto bg-white border border-slate-100 rounded-lg shadow-sm overflow-hidden">
              {/* Simple Banner */}
              <div className="bg-slate-900 px-6 py-8 flex items-center justify-between">
                 <div>
                    <h1 className="m-0 text-lg font-bold text-white tracking-tight leading-none">GenAI Metrics Hub</h1>
                    <p className="mt-2 text-[10px] text-slate-400 uppercase font-black tracking-widest leading-none">Weekly Digest • {mockData['{{report_period}}']}</p>
                 </div>
                 <Activity className="w-8 h-8 text-blue-500 opacity-50" />
              </div>
              
              <div className="p-8">
                 {/* 1. Executive Summary */}
                 <div className="mb-8">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 leading-none underline decoration-blue-500 underline-offset-4">Executive Summary</h4>
                    <div className="text-sm text-slate-700 leading-relaxed font-medium">
                       {header || "GenAI usage increased by 18% this week, driven primarily by RTL validation workflows. Provider stability remained healthy overall, though elevated latency was observed for Claude Sonnet on Thursday."}
                    </div>
                 </div>

                 {/* 2. Key Weekly Metrics */}
                 <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                       <span className="block text-[8px] text-slate-400 uppercase font-black mb-1">Total Signals</span>
                       <span className="text-sm font-bold text-slate-900 tabular-nums">42.5k</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                       <span className="block text-[8px] text-slate-400 uppercase font-black mb-1">Success Rate</span>
                       <span className="text-sm font-bold text-emerald-600 tabular-nums">99.96%</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                       <span className="block text-[8px] text-slate-400 uppercase font-black mb-1">Avg Latency</span>
                       <span className="text-sm font-bold text-slate-900 tabular-nums">{mockData['{{avg_latency}}']}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                       <span className="block text-[8px] text-slate-400 uppercase font-black mb-1">Est. Cost</span>
                       <span className="text-sm font-bold text-slate-900 tabular-nums">{mockData['{{est_cost}}']}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                       <span className="block text-[8px] text-slate-400 uppercase font-black mb-1">Active Apps</span>
                       <span className="text-sm font-bold text-slate-900 tabular-nums">{mockData['{{active_apps}}']}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-center">
                       <span className="block text-[8px] text-slate-400 uppercase font-black mb-1">Growth</span>
                       <span className="text-sm font-bold text-emerald-500 tabular-nums">{mockData['{{usage_growth}}']}</span>
                    </div>
                 </div>

                 {/* 3 & 4 Grid */}
                 <div className="grid grid-cols-2 gap-8 mb-8 pb-8 border-b border-slate-100">
                    <div>
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 leading-none">Top App Trends</h4>
                       <ul className="space-y-3">
                          <li className="flex items-center justify-between text-xs">
                             <span className="text-slate-600 font-bold">RTL Validation</span>
                             <span className="text-emerald-500 font-bold tabular-nums">↑ 24%</span>
                          </li>
                          <li className="flex items-center justify-between text-xs">
                             <span className="text-slate-600 font-bold">Spec Analyzer</span>
                             <span className="text-emerald-500 font-bold tabular-nums">↑ 8%</span>
                          </li>
                          <li className="flex items-center justify-between text-xs">
                             <span className="text-slate-600 font-bold">Coverage Asst</span>
                             <span className="text-rose-500 font-bold tabular-nums">↓ 11%</span>
                          </li>
                       </ul>
                    </div>
                    <div>
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 leading-none">Operational Alerts</h4>
                       <div className="space-y-2">
                          <div className="flex items-center space-x-2 bg-rose-50 text-rose-700 px-3 py-2 rounded border border-rose-100 text-[10px] font-bold">
                             <div className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
                             <span>Claude Sonnet Latency Spike</span>
                          </div>
                          <div className="flex items-center space-x-2 bg-blue-50 text-blue-700 px-3 py-2 rounded border border-blue-100 text-[10px] font-bold">
                             <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                             <span>SDK Stability Improved WoW</span>
                          </div>
                       </div>
                    </div>
                 </div>

                 {/* LiteLLM Weekly Insights */}
                 <div className="mb-8 pb-8 border-b border-slate-100">
                    <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-4 leading-none">LiteLLM Weekly Insights</h4>
                    <div className="grid grid-cols-3 gap-4">
                       <div>
                          <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-2">Top Active Teams</h5>
                          <ol className="list-decimal list-inside text-xs text-slate-700 font-medium space-y-1">
                             <li>Team A</li>
                             <li>Team B</li>
                             <li>Team C</li>
                          </ol>
                       </div>
                       <div>
                          <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-2">Top Active Models</h5>
                          <ol className="list-decimal list-inside text-xs text-slate-700 font-medium space-y-1">
                             <li>GPT-4.1</li>
                             <li>Claude Sonnet</li>
                             <li>Gemini 2.5 Pro</li>
                          </ol>
                       </div>
                       <div>
                          <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-2">Highest Error Models</h5>
                          <ol className="list-decimal list-inside text-xs text-rose-600 font-medium space-y-1">
                             <li>Model X</li>
                             <li>Model Y</li>
                             <li>Model Z</li>
                          </ol>
                       </div>
                    </div>
                 </div>

                 <div className="mt-12 pt-6 border-t border-slate-50 text-center">
                    <p className="m-0 text-[10px] text-slate-400 font-medium italic">{footer || "Generated automatically by GenAI Platform"}</p>
                 </div>
              </div>
           </div>
        </div>
      </div>
    );
  };

  if (loading || !config) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
        <Clock className="w-8 h-8 animate-spin mb-4 text-slate-700" />
        <span className="font-bold text-xs uppercase tracking-widest">Initializing reporting engine...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full">
      {/* Module Navigation */}
      <div className="border-b border-slate-800 bg-slate-900/50 w-full shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-12">
            <div className="flex items-center space-x-6 h-full">
              <button 
                onClick={() => setActiveTab('config')}
                className={`flex items-center space-x-2 h-full border-b-2 transition-colors cursor-pointer ${activeTab === 'config' ? 'border-blue-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                <span className="text-sm font-medium">Configuration</span>
              </button>
              <button 
                onClick={() => setActiveTab('history')}
                className={`flex items-center space-x-2 h-full border-b-2 transition-colors cursor-pointer ${activeTab === 'history' ? 'border-blue-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                <span className="text-sm font-medium">Delivery History</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-900">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="bg-blue-600/10 p-2 rounded-lg">
                  <Mail className="w-5 h-5 text-blue-400" />
                </div>
                <h2 className="text-3xl font-bold text-white tracking-tight">Reporting System</h2>
              </div>
              <p className="text-slate-500 font-medium text-sm">Design and schedule automated operational summaries for leadership teams.</p>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={handleSendTest}
                disabled={testing}
                className="flex items-center space-x-2 px-4 py-2 bg-slate-800 border border-slate-700 text-slate-300 rounded-lg hover:bg-slate-700 hover:text-white transition-all disabled:opacity-50 font-bold text-xs uppercase tracking-wider h-[40px]"
              >
                {testing ? <div className="animate-spin h-3.5 w-3.5 border-b-2 border-white rounded-full" /> : <Play className="w-3.5 h-3.5" />}
                <span>{testing ? 'Sending...' : 'Test Send'}</span>
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/40 disabled:opacity-50 font-bold text-xs uppercase tracking-wider h-[40px]"
              >
                {saving ? <div className="animate-spin h-3.5 w-3.5 border-b-2 border-white rounded-full" /> : <Save className="w-3.5 h-3.5" />}
                <span>{saving ? 'Persisting...' : 'Save Changes'}</span>
              </button>
            </div>
          </div>

      {(success || error) && (
        <div className={cn(
          "px-4 py-3 rounded-lg text-sm font-bold flex items-center shadow-lg transition-all",
          success ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
        )}>
          {success ? <CheckCircle className="w-4 h-4 mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
          {success || error}
        </div>
      )}

      {activeTab === 'config' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Controls Panel */}
          <div className="xl:col-span-5 space-y-8">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between bg-slate-800/10">
                   <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Operational Schedule</h3>
                   <div className="flex items-center space-x-2">
                     <span className="text-[10px] font-bold text-slate-600 uppercase">Automation</span>
                      <button
                        onClick={() => setConfig({ ...config, enabled: !config.enabled })}
                        className={cn(
                          "w-10 h-5 rounded-full p-1 transition-all",
                          config.enabled ? "bg-emerald-600" : "bg-slate-700"
                        )}
                      >
                        <div className={cn(
                          "w-3 h-3 bg-white rounded-full transition-all",
                          config.enabled ? "translate-x-5" : "translate-x-0"
                        )} />
                      </button>
                   </div>
                </div>

                <div className="p-8 space-y-8">
                  {/* Fixed Report Type */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                     <div>
                        <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Standard Policy</div>
                        <div className="text-sm font-bold text-slate-200">Weekly Operational Summary</div>
                     </div>
                     <div className="p-2 bg-blue-600/10 rounded-lg">
                        <Mail className="w-5 h-5 text-blue-400" />
                     </div>
                  </div>

                  {/* Header/Footer Text */}
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pl-1">Body Introduction</label>
                      <textarea
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-blue-500 transition-all font-medium resize-none"
                        rows={4}
                        value={config.headerText}
                        onChange={(e) => setConfig({ ...config, headerText: e.target.value })}
                        placeholder="Good morning Team..."
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pl-1">Compliance Signature</label>
                      <input
                        type="text"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:border-blue-500 transition-all font-medium"
                        value={config.footerText}
                        onChange={(e) => setConfig({ ...config, footerText: e.target.value })}
                        placeholder="Generated automatically by..."
                      />
                    </div>
                  </div>

                  {/* Delivery & Recipients */}
                  <div className="pt-6 border-t border-slate-800 space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                       <div>
                         <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pl-1">Frequency</label>
                         <select
                           className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                           value={config.frequency}
                           onChange={(e) => setConfig({...config, frequency: e.target.value as any})}
                         >
                           <option value="daily">Daily Pulse</option>
                           <option value="weekly">Weekly Rollup</option>
                           <option value="monthly">Monthly Governance</option>
                         </select>
                       </div>
                       {config.frequency === 'weekly' && (
                         <div>
                           <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pl-1">Day of Week</label>
                           <select
                             className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-bold"
                             value={config.schedule?.day || 'Monday'}
                             onChange={(e) => setConfig({ ...config, schedule: { ...config.schedule, day: e.target.value } })}
                           >
                             <option value="Monday">Monday</option>
                             <option value="Tuesday">Tuesday</option>
                             <option value="Wednesday">Wednesday</option>
                             <option value="Thursday">Thursday</option>
                             <option value="Friday">Friday</option>
                             <option value="Saturday">Saturday</option>
                             <option value="Sunday">Sunday</option>
                           </select>
                         </div>
                       )}
                       <div>
                         <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pl-1">Sync Time (UTC)</label>
                         <input
                           type="time"
                           className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono font-bold"
                           value={config.schedule.time}
                           onChange={(e) => setConfig({ ...config, schedule: { ...config.schedule, time: e.target.value } })}
                         />
                       </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 pl-1">Distribution Hub (Comma separated)</label>
                      <input
                        type="text"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 text-sm focus:outline-none focus:border-blue-500 transition-all font-bold tabular-nums"
                        placeholder="admin@enterprise.com, board@enterprise.com"
                        value={config.recipients.join(', ')}
                        onChange={(e) => updateRecipients(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Placeholders Reference */}
                  <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl">
                     <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.1em] mb-3 flex items-center">
                       <Hash className="w-3 h-3 mr-1.5" /> Contextual Variables
                     </p>
                     <div className="flex flex-wrap gap-2">
                        {PLACEHOLDERS.map(p => (
                          <code key={p} className="text-[9px] bg-slate-900 border border-slate-800 text-blue-400 px-1.5 py-0.5 rounded font-bold cursor-default hover:border-blue-500/50 transition-colors">{p}</code>
                        ))}
                     </div>
                  </div>
                </div>
            </div>
          </div>

          {/* Preview Panel */}
          <div className="xl:col-span-7 flex flex-col h-full overflow-hidden">
             <div className="sticky top-24 space-y-4">
                <div className="flex items-center justify-between px-2">
                   <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center">
                     <Activity className="w-3.5 h-3.5 mr-2 text-blue-500" /> Operational Context Preview
                   </h3>
                   <span className="text-[9px] text-slate-600 font-bold uppercase tabular-nums">1.2kb Serialized</span>
                </div>
                {renderEmailPreview()}
             </div>
          </div>
        </div>
      ) : (
        /* History View */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
           <div className="px-6 py-5 border-b border-slate-800 bg-slate-800/10">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Operational Delivery Logs</h3>
           </div>
           
           <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-950/50 text-[10px] font-black text-slate-600 uppercase tracking-[0.15em] border-b border-slate-800">
                    <th className="px-8 py-4">Delivery Timestamp</th>
                    <th className="px-8 py-4">Status</th>
                    <th className="px-8 py-4 text-right">Recipients</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-8 py-12 text-center text-slate-600 font-medium italic text-sm">No historical deliveries found in system logging.</td>
                    </tr>
                  ) : (
                    history.map((run, i) => (
                      <tr key={i} className="hover:bg-slate-800/30 transition-all font-medium text-sm">
                        <td className="px-8 py-5 text-slate-300">
                           <div className="flex items-center space-x-2">
                              <Clock className="w-3.5 h-3.5 text-slate-600" />
                              <span>{new Date(run.started_at).toLocaleString()}</span>
                           </div>
                        </td>
                        <td className="px-8 py-5">
                           <div className={cn(
                             "px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-tight inline-flex border",
                             run.status === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"
                           )}>
                             {run.status}
                           </div>
                        </td>
                        <td className="px-8 py-5 text-right text-slate-400 font-bold tabular-nums">{run.recipient_count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
           </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
