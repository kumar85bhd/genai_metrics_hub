import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, AlertCircle, RefreshCw, Loader2, ChevronRight, ChevronDown, Activity } from 'lucide-react';
import axios from 'axios';
import { cn } from '../lib/utils';

interface ValidationResult {
  app: string;
  status: 'valid' | 'invalid' | 'untested';
  errors?: string[];
  warnings?: string[];
  metricsSupported?: string[];
  complianceScore?: number;
}

export function ValidationPage() {
  const [results, setResults] = useState<ValidationResult[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedApp, setExpandedApp] = useState<string | null>(null);

  const fetchResults = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/metrics/validation');
      setResults(res.data);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDiagnostic = async () => {
    try {
      setIsTesting(true);
      // Trigger a fresh run
      await axios.get('/api/metrics/validation/trigger');
      await fetchResults();
    } catch (e) {
      console.error(e);
    } finally {
      setIsTesting(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const toggleExpand = (appName: string) => {
    setExpandedApp(expandedApp === appName ? null : appName);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight leading-tight mb-2">Provider Status & Governance</h2>
          <p className="text-slate-500 font-medium text-sm">Real-time SDK compliance monitoring and diagnostic auditing for integrated LLM providers.</p>
        </div>
        <button 
          onClick={handleDiagnostic}
          disabled={isTesting}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-600/20 transition-all flex items-center space-x-2 disabled:bg-blue-800 disabled:text-slate-400 text-xs uppercase tracking-wider"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
          <span>{isTesting ? 'Analyzing SDKs...' : 'Execute Diagnostic'}</span>
        </button>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="grid grid-cols-12 bg-slate-950 border-b border-slate-800 px-6 py-4 font-black text-slate-500 uppercase tracking-[0.2em] text-[10px]">
          <div className="col-span-3">Provider Identity</div>
          <div className="col-span-2 text-center">Compliance Status</div>
          <div className="col-span-2 text-center">SDK Score</div>
          <div className="col-span-5 text-right">Latest Signals</div>
        </div>

        <div className="divide-y divide-slate-800">
          {loading && (
             <div className="p-12 text-center flex flex-col items-center">
                <Loader2 className="w-8 h-8 text-slate-800 animate-spin mb-4" />
                <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">Parsing integration schemas...</span>
             </div>
          )}
          {!loading && results.map((result, idx) => (
            <div key={idx} className={cn("transition-all", expandedApp === result.app ? "bg-slate-950" : "hover:bg-slate-800/30")}>
              <div 
                className="grid grid-cols-12 px-6 py-5 items-center cursor-pointer group"
                onClick={() => toggleExpand(result.app)}
              >
                <div className="col-span-3 flex items-center space-x-3">
                  <div className="p-1 text-slate-700 group-hover:text-slate-400 font-bold">
                    {expandedApp === result.app ? '−' : '+'}
                  </div>
                  <span className="font-bold text-slate-200 text-sm tracking-tight">{result.app}</span>
                </div>
                
                <div className="col-span-2 flex justify-center">
                  {result.status === 'valid' && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-widest border border-emerald-500/20">
                      <CheckCircle className="w-3 h-3 mr-1.5" /> Compliant
                    </span>
                  )}
                  {result.status === 'invalid' && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded bg-rose-500/10 text-rose-400 text-[10px] font-bold uppercase tracking-widest border border-rose-500/20">
                      <XCircle className="w-3 h-3 mr-1.5" /> Failed
                    </span>
                  )}
                  {result.status === 'untested' && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded bg-slate-800 text-slate-500 text-[10px] font-bold uppercase tracking-widest border border-slate-700">
                      <AlertCircle className="w-3 h-3 mr-1.5" /> Untested
                    </span>
                  )}
                </div>

                <div className="col-span-2 text-center">
                  {result.complianceScore !== undefined && (
                    <span className={cn(
                      "text-sm font-black tabular-nums",
                      result.complianceScore >= 90 ? "text-emerald-500" : result.complianceScore >= 70 ? "text-amber-500" : "text-rose-500"
                    )}>
                      {result.complianceScore}<span className="text-[10px] ml-0.5">%</span>
                    </span>
                  )}
                </div>

                <div className="col-span-5 flex justify-end space-x-2">
                   {result.status === 'valid' && !result.warnings?.length && (
                     <span className="text-xs text-slate-700 font-medium italic">No active warnings</span>
                   )}
                   {result.warnings && result.warnings.length > 0 && (
                      <span className="text-[10px] text-amber-500 font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded uppercase tracking-tight">
                         {result.warnings.length} Warning{result.warnings.length > 1 ? 's' : ''}
                      </span>
                   )}
                   {result.errors && result.errors.length > 0 && (
                      <span className="text-[10px] text-rose-500 font-bold bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded uppercase tracking-tight">
                         {result.errors.length} Critical Fault{result.errors.length > 1 ? 's' : ''}
                      </span>
                   )}
                </div>
              </div>

              {expandedApp === result.app && (
                <div className="px-14 pb-8 pt-2 space-y-6">
                   <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
                        <h4 className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-5 flex items-center italic">
                           <Activity className="w-3 h-3 mr-2 text-blue-500" /> Audit Identity
                        </h4>
                        <div className="space-y-4">
                           <div className="flex flex-col">
                              <span className="text-[9px] text-slate-500 font-bold uppercase mb-1 tracking-tight">Request / Correlation ID</span>
                              <code className="text-[11px] text-blue-400 font-mono font-bold bg-blue-400/5 px-2 py-1 rounded inline-block w-fit">req-{Math.random().toString(36).substr(2, 9)}</code>
                           </div>
                           <div className="flex flex-col">
                              <span className="text-[9px] text-slate-500 font-bold uppercase mb-1 tracking-tight">Integrated Provider / Model</span>
                              <span className="text-xs text-slate-300 font-bold">{result.app}</span>
                           </div>
                           <div className="flex flex-col">
                              <span className="text-[9px] text-slate-500 font-bold uppercase mb-1 tracking-tight">Analysis Timestamp</span>
                              <span className="text-xs text-slate-300 font-bold">{new Date().toLocaleString()}</span>
                           </div>
                           <div className="flex flex-col">
                              <span className="text-[9px] text-slate-500 font-bold uppercase mb-1 tracking-tight">Current Retry Status</span>
                              <span className="text-xs text-slate-400 font-bold flex items-center">
                                 <div className={cn("w-1 h-1 rounded-full mr-2", result.status === 'invalid' ? "bg-rose-500 animate-pulse" : "bg-emerald-500")} />
                                 {result.status === 'invalid' ? 'Pending Manual Retry' : 'Steady State'}
                              </span>
                           </div>
                        </div>
                      </div>

                      <div className="lg:col-span-2 flex flex-col space-y-4">
                         {result.status === 'invalid' && result.errors && result.errors.length > 0 && (
                            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-5 shadow-inner">
                              <div className="flex items-center space-x-2 mb-3 text-rose-400">
                                 <AlertCircle className="w-4 h-4" />
                                 <h4 className="text-[11px] font-black uppercase tracking-widest">Failure Reason & Diagnosis</h4>
                              </div>
                              <p className="text-sm text-rose-200/80 mb-4 font-medium italic leading-relaxed">
                                 "The provider failed automated schema validation. Critical signals missing from telemetry stream."
                              </p>
                              <ul className="space-y-2">
                                {result.errors.map((err, i) => (
                                  <li key={i} className="flex items-start text-xs text-rose-300 font-medium whitespace-normal bg-rose-500/5 p-2 rounded">
                                     <div className="w-1 h-1 rounded-full bg-rose-500 mt-1.5 mr-3 shrink-0" />
                                     <span>{err}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                         )}

                         {result.status === 'valid' && result.errors && result.errors.length > 0 && (
                           <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-5">
                             <div className="flex items-center space-x-2 mb-3 text-rose-400">
                                <XCircle className="w-4 h-4" />
                                <h4 className="text-[11px] font-black uppercase tracking-widest">Compliance Violations</h4>
                             </div>
                             <ul className="space-y-2">
                               {result.errors.map((err, i) => (
                                 <li key={i} className="flex items-start text-xs text-rose-300 font-medium whitespace-normal">
                                    <div className="w-1 h-1 rounded-full bg-rose-500 mt-1.5 mr-3 shrink-0" />
                                    <span>{err}</span>
                                 </li>
                               ))}
                             </ul>
                           </div>
                         )}

                         {result.warnings && result.warnings.length > 0 && (
                           <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-5">
                             <div className="flex items-center space-x-2 mb-3 text-amber-500">
                                <AlertCircle className="w-4 h-4" />
                                <h4 className="text-[11px] font-black uppercase tracking-widest">Operational Warnings</h4>
                             </div>
                             <ul className="space-y-2">
                               {result.warnings.map((warn, i) => (
                                 <li key={i} className="flex items-start text-xs text-amber-200 font-medium whitespace-normal">
                                    <div className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 mr-3 shrink-0" />
                                    <span>{warn}</span>
                                 </li>
                               ))}
                             </ul>
                           </div>
                         )}

                         {result.metricsSupported && result.metricsSupported.length > 0 && (
                           <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                             <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">
                               Discovered Signal Vector
                             </h4>
                             <div className="flex flex-wrap gap-2">
                               {result.metricsSupported.map(m => (
                                 <span key={m} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-400 text-[9px] font-black uppercase tracking-tight">
                                   {m}
                                 </span>
                               ))}
                             </div>
                           </div>
                         )}
                      </div>
                   </div>

                   <div className="flex items-center justify-between pt-4 border-t border-slate-800/50">
                      <div className="flex items-center space-x-4 text-[10px] text-slate-600 font-bold uppercase">
                         <span>Retry Policy: Exponential Backoff</span>
                         <span className="w-1 h-1 bg-slate-800 rounded-full" />
                         <span>Last Attempt: Successful</span>
                      </div>
                      <button className="text-[10px] font-black text-blue-500 uppercase hover:text-blue-400 transition-colors">
                        Inspect Detailed Logs →
                      </button>
                   </div>
                </div>
              )}
            </div>
          ))}
          {!loading && results.length === 0 && (
             <div className="p-12 text-center text-slate-600 italic font-medium">
               No diagnostic records found on platform.
             </div>
          )}
        </div>
      </div>

      <div className="mt-12 bg-blue-600/10 border border-blue-500/20 rounded-2xl p-8 flex items-center justify-between">
         <div className="max-w-2xl">
            <h3 className="text-lg font-bold text-white mb-2 font-sans tracking-tight">Automated Compliance Enforcement</h3>
            <p className="text-sm text-slate-400 leading-relaxed font-medium">
              The platform periodically validates all registered providers against internal GenAI governance standards. 
              Violation of schema integrity may result in temporary exclusion from global aggregation pipelines.
            </p>
         </div>
         <button className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-[0.15em] transition-all border border-slate-800 whitespace-nowrap ml-8">
           Compliance Report PDF
         </button>
      </div>
    </div>
  );
}
