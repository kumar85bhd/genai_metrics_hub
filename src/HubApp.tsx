/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import DashboardPage from './components/DashboardPage';
import { ValidationPage } from './components/ValidationPage';
import { LayoutDashboard, CheckCircle } from 'lucide-react';

export function HubApp({ seedCounter }: { seedCounter: number }) {
  const location = useLocation();
  const pageName = location.pathname.includes('validation') ? 'validation' : 'dashboard';

  return (
    <div className="relative min-h-screen bg-slate-950 pb-16 w-full overflow-x-hidden">
      
      {/* Metrics Module Navigation */}
      <div className="border-b border-slate-800 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-6 h-12">
            <Link
              to="/metrics/dashboard"
              className={`flex items-center space-x-2 h-full border-b-2 transition-colors ${pageName === 'dashboard' ? 'border-blue-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
            >
              <LayoutDashboard size={14} />
              <span className="text-sm font-medium">Overview</span>
            </Link>
            <Link
              to="/metrics/validation"
              className={`flex items-center space-x-2 h-full border-b-2 transition-colors ${pageName === 'validation' ? 'border-blue-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
            >
              <CheckCircle size={14} />
              <span className="text-sm font-medium">Validation</span>
            </Link>
          </div>
        </div>
      </div>

      <Routes>
        <Route path="dashboard" element={<DashboardPage seedCounter={seedCounter} />} />
        <Route path="validation" element={<ValidationPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </div>
  );
}


