import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ParkingProvider, useParking } from './context/ParkingContext';
import { LoginScreen } from './components/LoginScreen';
import { AppShell } from './components/AppShell';
import { OverviewView } from './components/OverviewView';
import { ParkCarView } from './components/ParkCarView';
import { FindCarView } from './components/FindCarView';
import { IndoorNavigationView } from './components/IndoorNavigationView';
import { ParkingHistoryView } from './components/ParkingHistoryView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { ParkyVoiceAssistantView } from './components/ParkyVoiceAssistantView';
import { DemoWalkthroughOverlay } from './components/DemoWalkthroughOverlay';

function AppRouter() {
  const { user } = useParking();

  if (!user.isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<OverviewView />} />
        <Route path="/park" element={<ParkCarView />} />
        <Route path="/find" element={<FindCarView />} />
        <Route path="/parky" element={<ParkyVoiceAssistantView />} />
        <Route path="/admin" element={<AdminDashboardView />} />
        <Route path="/navigate" element={<IndoorNavigationView />} />
        <Route path="/history" element={<ParkingHistoryView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <DemoWalkthroughOverlay />
    </AppShell>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ParkingProvider>
        <AppRouter />
      </ParkingProvider>
    </HashRouter>
  );
}
