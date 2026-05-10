import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HubApp } from './HubApp';
import { LiteLLMApp } from './LiteLLMApp';
import { DashboardHeader } from './components/DashboardHeader';
import { EmailSettingsPage } from './components/EmailSettingsPage';

function AppLayout() {
  const location = useLocation();

  // Determine current active tab
  let currentTab = 'metrics';
  if (location.pathname.startsWith('/litellm')) currentTab = 'litellm';
  if (location.pathname.startsWith('/reporting')) currentTab = 'reporting';

  const [seedCounter, setSeedCounter] = useState(0);

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 w-full overflow-x-hidden text-slate-300 font-sans">
      <DashboardHeader 
        currentTab={currentTab}
        onSeedComplete={() => setSeedCounter(c => c + 1)} 
      />
      
      <div className="flex-1 flex flex-col relative w-full overflow-hidden">
        <Routes>
          <Route path="/metrics/*" element={<HubApp seedCounter={seedCounter} />} />
          <Route path="/litellm/*" element={<LiteLLMApp />} />
          <Route path="/reporting/*" element={<EmailSettingsPage />} />
          <Route path="*" element={<Navigate to="/metrics" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter basename="/genai-metric">
      <AppLayout />
    </BrowserRouter>
  );
}
