/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import DashboardPage from './components/DashboardPage';
import { ValidationPage } from './components/ValidationPage';
import { EmailSettingsPage } from './components/EmailSettingsPage';
import { DashboardHeader } from './components/DashboardHeader';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'validation' | 'email'>('dashboard');
  const [seedCounter, setSeedCounter] = useState(0);
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await fetch('/api/metrics/seed', { method: 'POST' });
      setSeedCounter(c => c + 1);
    } catch (e) {
      console.error(e);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 pb-16">
      <DashboardHeader 
        currentPage={currentPage} 
        onNavigate={setCurrentPage}
        onSeedComplete={() => setSeedCounter(c => c + 1)}
      />
      {currentPage === 'dashboard' && <DashboardPage seedCounter={seedCounter} />}
      {currentPage === 'validation' && <ValidationPage />}
      {currentPage === 'email' && <EmailSettingsPage />}
      
      {/* Hidden/Subtle Demo Control for V1 future-proofing */}
      <div className="fixed bottom-4 left-4 z-50 opacity-30 hover:opacity-100 transition-opacity">
        <button 
          onClick={handleSeed}
          disabled={seeding}
          title="Seed Demo Data"
          className="bg-slate-800 text-white text-[10px] uppercase font-bold tracking-wider px-3 py-1.5 rounded-md shadow-lg flex items-center hover:bg-slate-700"
        >
          {seeding ? 'Seeding...' : 'Demo Data'}
        </button>
      </div>
    </div>
  );
}


