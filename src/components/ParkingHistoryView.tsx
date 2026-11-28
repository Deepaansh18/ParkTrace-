import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Ticket,
  Navigation,
  Share2,
  BellRing,
  Check,
  Clock,
  Sliders,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import type { ParkingSession } from '../types/parking';
import {
  calculateDurationMinutes,
  calculateParkingFee,
  formatDuration,
} from '../utils/parkingLogic';
import { DigitalTicketModal } from './DigitalTicketModal';

export function ParkingHistoryView() {
  const {
    sessions,
    language,
    settings,
    updateSettings,
    openNavigationForSession,
    endParkingSession,
    requestNotificationPermission,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [ticketSession, setTicketSession] = useState<ParkingSession | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filteredSessions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.vehiclePlate.toLowerCase().includes(q) ||
        s.slotId.toLowerCase().includes(q) ||
        s.ticketId.toLowerCase().includes(q) ||
        (s.model || '').toLowerCase().includes(q)
      );
    });
  }, [sessions, statusFilter, searchTerm]);

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    if (res === 'granted') {
      setNotifFeedback(isHi ? 'ब्राउज़र ओवरस्टे अलर्ट सक्रिय हो गए।' : 'Browser overstay alerts enabled.');
    } else if (res === 'denied') {
      setNotifFeedback(isHi ? 'ब्राउज़र में नोटिफिकेशन की अनुमति अस्वीकार है।' : 'Notification permission denied in browser settings.');
    } else if (res === 'unsupported') {
      setNotifFeedback(isHi ? 'ब्राउज़र नोटिफिकेशन उपलब्ध नहीं है।' : 'Browser notifications are unavailable in this environment.');
    } else {
      setNotifFeedback('Notification prompt dismissed.');
    }
    setTimeout(() => setNotifFeedback(''), 4000);
  };

  const handleShareSession = async (s: ParkingSession) => {
    const text = `ParkTrace — Vehicle ${s.vehiclePlate} parked at ${s.facilityName} · ${s.slotId} (${s.row}). Ticket ${s.ticketId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `Parking Pass ${s.vehiclePlate}`, text });
        return;
      } catch {
        // Fallback
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(s.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
            {t.nav.history}
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            Review active and past parking sessions, duration timers, fee estimates, and digital passes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/park')}
          className="btn btn-primary text-xs py-2 px-4 shadow-sm"
        >
          <Plus size={16} />
          <span>New Parking Session</span>
        </button>
      </div>

      {/* Fee & Notification Controls Bar */}
      <section className="card p-5 border border-line">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4 text-wine-700" />
            <h3 className="text-sm font-semibold text-wine-900">
              Timer &amp; Fee Parameters
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2 text-ink">
              <span>Rate (₹/hr):</span>
              <input
                type="number"
                min={10}
                max={300}
                step={10}
                value={settings.hourlyRate}
                onChange={(e) =>
                  updateSettings({
                    hourlyRate: Math.max(10, Number(e.target.value) || 40),
                  })
                }
                aria-label="Hourly parking rate in INR"
                className="field w-20 h-9 py-1 px-2.5 font-mono"
              />
            </label>

            <label className="flex items-center gap-2 text-ink">
              <span>Overstay (mins):</span>
              <input
                type="number"
                min={30}
                max={720}
                step={15}
                value={settings.overstayThresholdMinutes}
                onChange={(e) =>
                  updateSettings({
                    overstayThresholdMinutes: Math.max(30, Number(e.target.value) || 180),
                  })
                }
                aria-label="Overstay alert threshold in minutes"
                className="field w-20 h-9 py-1 px-2.5 font-mono"
              />
            </label>

            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className={`btn text-xs py-1 px-3 min-h-[36px] ${
                settings.notificationsEnabled ? 'btn-gold' : 'btn-ghost'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>
                {settings.notificationsEnabled ? 'Alerts Active' : 'Enable Overstay Alerts'}
              </span>
            </button>
          </div>
        </div>
        {notifFeedback && (
          <p className="text-xs text-wine-700 mt-2 font-medium">{notifFeedback}</p>
        )}
      </section>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="history-search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search plate, slot (B2-ZB-12), or ticket ID..."
            className="field pl-10 h-10 text-xs"
          />
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-pill bg-cream-100 border border-line self-start"
          role="group"
          aria-label="Filter sessions by status"
        >
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1 rounded-pill text-xs font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === tab
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab === 'all'
                ? `${t.common.all} (${sessions.length})`
                : tab === 'active'
                  ? `${t.common.active} (${sessions.filter((s) => s.status === 'active').length})`
                  : `${t.common.completed} (${sessions.filter((s) => s.status === 'completed').length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Session Cards */}
      {filteredSessions.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-base font-semibold text-wine-900">No matching parking sessions</p>
          <p className="text-sm text-ink-muted mt-1">
            Try clearing your search filter or register a new vehicle.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((sess) => {
            const isActive = sess.status === 'active';
            const elapsedSec = Math.max(
              1,
              Math.floor(
                ((sess.endTime ? new Date(sess.endTime).getTime() : nowMs) -
                  new Date(sess.startTime).getTime()) /
                  1000
              )
            );
            const fee =
              !isActive && typeof sess.feePaid === 'number'
                ? sess.feePaid
                : calculateParkingFee(sess.startTime, settings.hourlyRate, sess.endTime);

            return (
              <div
                key={sess.id}
                className="card p-5 border border-line flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-gold-400/80 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-ok-soft text-ok border border-ok/40'
                        : 'bg-cream-100 text-ink-muted border border-line'
                    }`}
                  >
                    <Clock size={22} />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-base text-wine-900">
                        {sess.vehiclePlate}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-pill ${
                          isActive
                            ? 'bg-ok-soft text-ok'
                            : 'bg-cream-200 text-ink-muted'
                        }`}
                      >
                        {isActive ? 'Active' : 'Completed'}
                      </span>
                    </div>

                    <p className="text-xs text-ink-soft mt-0.5">
                      {sess.facilityName} ·{' '}
                      <span className="font-mono font-semibold text-wine-700">{sess.slotId}</span> (
                      {sess.floor === 'B1' ? 'Basement 1' : 'Basement 2'}, {sess.zone === 'ZA' ? 'Zone A' : 'Zone B'}
                      )
                    </p>

                    <div className="flex items-center gap-3 text-xs text-ink-muted mt-1 tabular-nums">
                      <span>Checked in: {new Date(sess.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span>·</span>
                      <span>Duration: {formatDuration(elapsedSec)}</span>
                      <span>·</span>
                      <span className="font-semibold text-ok">Fee: ₹{fee}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                  {isActive && (
                    <button
                      type="button"
                      onClick={() => {
                        openNavigationForSession(sess.id);
                        navigate('/navigate');
                      }}
                      className="btn btn-primary text-xs py-1.5 px-3 min-h-[36px]"
                    >
                      <Navigation size={14} />
                      <span>Navigate</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setTicketSession(sess)}
                    className="btn btn-gold text-xs py-1.5 px-3 min-h-[36px]"
                  >
                    <Ticket size={14} />
                    <span>Pass</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareSession(sess)}
                    className="btn btn-ghost text-xs py-1.5 px-3 min-h-[36px]"
                    title="Share details"
                  >
                    {copiedId === sess.id ? <Check size={14} className="text-ok" /> : <Share2 size={14} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {ticketSession && (
        <DigitalTicketModal
          session={ticketSession}
          onClose={() => setTicketSession(null)}
          onNavigate={() => {
            openNavigationForSession(ticketSession.id);
            setTicketSession(null);
            navigate('/navigate');
          }}
        />
      )}
    </div>
  );
}
