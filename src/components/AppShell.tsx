import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  LogOut,
  Accessibility,
  Play,
  X,
  Languages,
  CheckCircle2,
  Clock,
  Car,
  Navigation,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const navigate = useNavigate();
  const {
    language,
    setLanguage,
    settings,
    updateSettings,
    user,
    logout,
    activities,
    unreadAlerts,
    markAlertsRead,
    startDemoWalkthrough,
    isDemoRunning,
    stopDemoWalkthrough,
  } = useParking();

  const t = getTranslations(language);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleToggleNotif = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) markAlertsRead();
  };

  const toggleAccessibility = () => {
    const next = !settings.accessibilityMode;
    updateSettings({ accessibilityMode: next });
    if (next) {
      document.documentElement.setAttribute('data-accessible', 'true');
    } else {
      document.documentElement.removeAttribute('data-accessible');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col md:flex-row">
      {/* Wine Sidebar (Desktop left rail / Mobile bottom bar) */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Controls */}
        <header className="h-16 px-4 sm:px-8 border-b border-line bg-cream-50/80 backdrop-blur-md flex items-center justify-between z-20 sticky top-0">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-lg text-wine-900 md:hidden">
              ParkTrace
            </span>
            <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded-pill bg-gold-100 text-gold-800 border border-gold-300">
              {settings.facilityName}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate('/navigate')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-full bg-rose-600 text-white border border-rose-700 shadow-sm hover:bg-rose-700 transition-colors cursor-pointer"
              aria-label="Open indoor parking navigation"
            >
              <Navigation size={15} />
              <span className="hidden sm:inline">Indoor Navigation</span>
              <span className="sm:hidden">Navigate</span>
            </button>
            {/* Language Switcher */}
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-pill border border-line bg-cream-100 text-ink hover:bg-gold-100 transition-colors cursor-pointer"
              title="Toggle English / हिन्दी"
            >
              <Languages size={14} className="text-wine-700" />
              <span>{language === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>

            {/* Accessibility Mode Toggle */}
            <button
              type="button"
              onClick={toggleAccessibility}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-pill border transition-colors cursor-pointer ${
                settings.accessibilityMode
                  ? 'bg-wine-700 text-cream-100 border-wine-700 shadow-sm'
                  : 'bg-cream-100 text-ink border-line hover:bg-cream-200'
              }`}
              title="Accessibility: High contrast, larger fonts"
            >
              <Accessibility size={14} />
              <span className="hidden sm:inline">A11y</span>
            </button>

            {/* Demo Walkthrough Trigger */}
            <button
              type="button"
              onClick={isDemoRunning ? stopDemoWalkthrough : startDemoWalkthrough}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-pill border transition-colors cursor-pointer ${
                isDemoRunning
                  ? 'bg-wine-600 text-cream-100 border-wine-600 animate-pulse'
                  : 'bg-gold-100 text-gold-800 border-gold-300 hover:bg-gold-200'
              }`}
              title="Interactive Demo Walkthrough"
            >
              <Play size={13} />
              <span className="hidden sm:inline">Demo</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={handleToggleNotif}
                className="w-9 h-9 rounded-full flex items-center justify-center border border-line bg-cream-100 hover:bg-cream-200 text-ink relative cursor-pointer"
                aria-label="Activity alerts"
              >
                <Bell size={16} />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-wine-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-cream-50 border border-line shadow-lift p-4 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-line">
                    <span className="font-semibold text-sm text-wine-900">
                      {language === 'hi' ? 'हाल की गतिविधियाँ' : 'Recent Parking Activity'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="p-1 rounded-md text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <div className="divide-y divide-line/60 max-h-72 overflow-y-auto mt-2 space-y-1">
                    {activities.slice(0, 6).map((act) => (
                      <div key={act.id} className="py-2.5 text-xs">
                        <div className="font-semibold text-ink flex items-center justify-between">
                          <span>{act.title}</span>
                          <span className="text-[10px] text-ink-muted">
                            {new Date(act.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-ink-soft mt-0.5 leading-snug">{act.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sign Out / User */}
            {user.isAuthenticated && (
              <button
                type="button"
                onClick={logout}
                className="p-1.5 rounded-full hover:bg-cream-200 text-ink-muted hover:text-bad transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </header>

        {/* Page Main View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-28 md:pb-12 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
