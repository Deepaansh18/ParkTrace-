import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Navigation,
  Share2,
  Ticket,
  Clock,
  MapPin,
  HelpCircle,
  Car,
  Check,
  MessageCircle,
  X,
  PhoneCall,
  AlertCircle,
  Building2,
  Sparkles,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import { ASSETS } from '../data/seedData';
import type { ParkingSession } from '../types/parking';
import {
  calculateParkingFee,
  formatDuration,
  normalizePlate,
} from '../utils/parkingLogic';
import { DigitalTicketModal } from './DigitalTicketModal';

export function FindCarView() {
  const {
    sessions,
    language,
    settings,
    openNavigationForSession,
    openNavigationForSlot,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const activeSessions = useMemo(
    () => sessions.filter((s) => s.status === 'active'),
    [sessions]
  );

  const [query, setQuery] = useState(activeSessions[0]?.vehiclePlate || '');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    activeSessions[0]?.id || null
  );
  const [searchedPlate, setSearchedPlate] = useState<string>(
    activeSessions[0]?.vehiclePlate || ''
  );
  const [notFoundPlate, setNotFoundPlate] = useState<string>('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [shareFeedback, setShareFeedback] = useState('');
  const [showTicket, setShowTicket] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Live 1-second timer tick for active parking duration
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentSession: ParkingSession | null = useMemo(() => {
    if (selectedSessionId) {
      const exact = sessions.find((s) => s.id === selectedSessionId);
      if (exact) return exact;
    }
    if (!searchedPlate) return activeSessions[0] || null;
    const norm = normalizePlate(searchedPlate);
    return (
      sessions.find((s) => s.status === 'active' && normalizePlate(s.vehiclePlate) === norm) ||
      sessions.find((s) => normalizePlate(s.vehiclePlate) === norm) ||
      null
    );
  }, [selectedSessionId, searchedPlate, sessions, activeSessions]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePlate(query);
    if (!norm) {
      setNotFoundPlate('');
      setSelectedSessionId(null);
      setSearchedPlate('');
      return;
    }

    const match =
      sessions.find((s) => s.status === 'active' && normalizePlate(s.vehiclePlate) === norm) ||
      sessions.find((s) => normalizePlate(s.vehiclePlate) === norm);

    if (match) {
      setSelectedSessionId(match.id);
      setSearchedPlate(match.vehiclePlate);
      setNotFoundPlate('');
    } else {
      setSelectedSessionId(null);
      setSearchedPlate(norm);
      setNotFoundPlate(norm);
    }
  };

  const handlePickVehicle = (sess: ParkingSession) => {
    setQuery(sess.vehiclePlate);
    setSelectedSessionId(sess.id);
    setSearchedPlate(sess.vehiclePlate);
    setNotFoundPlate('');
  };

  const buildShareText = (s: ParkingSession) => {
    const floorText = s.floor === 'B1' ? 'Basement 1' : 'Basement 2';
    const zoneText = s.zone === 'ZA' ? 'Zone A' : 'Zone B';
    return `ParkTrace — Vehicle ${s.vehiclePlate} is parked at ${s.facilityName}: ${floorText}, ${zoneText}, ${s.row}, Slot ${String(
      s.slotNumber
    ).padStart(2, '0')} (${s.slotId}). Ticket: ${s.ticketId}`;
  };

  const handleWebShare = async (s: ParkingSession) => {
    const text = buildShareText(s);
    if (navigator.share) {
      try {
        await navigator.share({ title: `Car Location: ${s.vehiclePlate}`, text });
        setShareFeedback(isHi ? 'लोकेशन शेयर की गई!' : 'Location shared!');
        setTimeout(() => setShareFeedback(''), 2500);
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareFeedback(isHi ? 'क्लिपबोर्ड पर कॉपी हो गया' : 'Location copied to clipboard');
      setTimeout(() => setShareFeedback(''), 2500);
    } catch {
      setShareFeedback('Ready to share');
    }
  };

  const elapsedSeconds = currentSession
    ? Math.max(
        1,
        Math.floor(
          ((currentSession.endTime ? new Date(currentSession.endTime).getTime() : nowMs) -
            new Date(currentSession.startTime).getTime()) /
            1000
        )
      )
    : 0;

  const estimatedFee = currentSession
    ? currentSession.status === 'completed' && typeof currentSession.feePaid === 'number'
      ? currentSession.feePaid
      : calculateParkingFee(
          currentSession.startTime,
          settings.hourlyRate,
          currentSession.endTime
        )
    : 0;

  // Unique recent vehicles for quick-select chips
  const quickVehicles = useMemo(() => {
    const seen = new Set<string>();
    const list: ParkingSession[] = [];
    for (const s of [...activeSessions, ...sessions]) {
      const norm = normalizePlate(s.vehiclePlate);
      if (!seen.has(norm)) {
        seen.add(norm);
        list.push(s);
      }
    }
    return list.slice(0, 6);
  }, [activeSessions, sessions]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Search Bar Header */}
      <section className="card p-6 sm:p-8 space-y-4 shadow-soft border border-line">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="badge-offline">
                <Sparkles size={13} className="text-wine-700" />
                {t.badgeAssistant}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
              {t.find.title}
            </h1>
            <p className="text-sm text-ink-soft mt-1">{t.find.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            className="btn btn-ghost text-xs py-2 px-3.5 min-h-[40px] self-start cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-wine-700" />
            <span>{t.find.lostCarBtn}</span>
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 pt-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="find-vehicle-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.find.searchPlaceholder}
              className="field pl-12 font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
          >
            <Search className="w-4 h-4" />
            <span>{t.find.searchBtn}</span>
          </button>
        </form>

        {/* Quick Vehicle Presets */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted mr-1">
            {t.find.recentVehicles}:
          </span>
          {quickVehicles.map((v) => {
            const isSelected = currentSession?.id === v.id && !notFoundPlate;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handlePickVehicle(v)}
                className={`px-3 py-1.5 rounded-pill text-xs font-mono font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-wine-600 border-wine-600 text-cream-100 shadow-sm'
                    : 'bg-cream-100 border-line text-ink hover:bg-gold-100'
                }`}
              >
                <span>{v.vehiclePlate}</span>
                <span className={v.status === 'active' ? 'text-ok' : 'text-ink-muted'}>
                  {v.status === 'active' ? v.slotId : (isHi ? 'पुराना' : 'Past')}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Error / Not Found State */}
      {notFoundPlate && (
        <section
          role="status"
          className="card text-center p-8 max-w-xl mx-auto space-y-4 border border-line"
        >
          <div className="w-12 h-12 rounded-full bg-bad-soft text-bad flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-display font-semibold text-wine-900">
            {t.find.notFoundTitle} for “{notFoundPlate}”
          </h3>
          <p className="text-sm text-ink-soft">{t.find.notFoundDesc}</p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/park')}
              className="btn btn-primary text-xs"
            >
              {isHi ? 'अभी गाड़ी दर्ज करें' : 'Register This Vehicle Now'}
            </button>
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="btn btn-ghost text-xs"
            >
              {isHi ? 'सहायता डेस्क' : 'Contact Help Desk'}
            </button>
          </div>
        </section>
      )}

      {/* Empty State when no sessions exist */}
      {!notFoundPlate && !currentSession && (
        <section className="card text-center p-10 max-w-xl mx-auto space-y-4">
          <Car className="w-10 h-10 text-ink-muted mx-auto" />
          <h3 className="text-lg font-display font-semibold text-wine-900">
            {isHi ? 'कोई सहेजी गई गाड़ी नहीं है' : 'No saved vehicles yet'}
          </h3>
          <p className="text-sm text-ink-soft">
            {t.findNoSession}
          </p>
          <button
            type="button"
            onClick={() => navigate('/park')}
            className="btn btn-primary text-sm shadow-sm"
          >
            {t.ctaPark}
          </button>
        </section>
      )}

      {/* Retrieved Vehicle Card */}
      {!notFoundPlate && currentSession && (
        <section className="card overflow-hidden p-0 shadow-lift border border-line">
          <div className="grid lg:grid-cols-12 items-stretch">
            {/* Left Imagery & Status */}
            <div className="lg:col-span-5 relative min-h-[240px] bg-wine-950 flex flex-col justify-between p-6 text-cream-100">
              <img
                src={currentSession.vehicleType === 'SUV' ? ASSETS.suv : ASSETS.sedan}
                alt={`${currentSession.vehicleType} vehicle ${currentSession.vehiclePlate}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover absolute inset-0 opacity-40"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-wine-950 via-wine-950/40 to-transparent" />

              <div className="relative z-10 flex items-center justify-between">
                <span className="text-xs font-mono text-gold-300 bg-wine-900/80 backdrop-blur-sm border border-gold-400/40 px-3 py-1 rounded-pill">
                  {currentSession.ticketId}
                </span>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-pill ${
                    currentSession.status === 'active'
                      ? 'bg-ok-soft text-ok border border-ok/40'
                      : 'bg-cream-200 text-ink-muted'
                  }`}
                >
                  {currentSession.status === 'active'
                    ? isHi ? 'सक्रिय सेशन' : 'Active Session'
                    : isHi ? 'समाप्त' : 'Completed Session'}
                </span>
              </div>

              <div className="relative z-10 mt-12">
                <p className="text-xs text-cream-300 uppercase tracking-wider font-semibold">
                  {isHi ? 'पंजीकरण संख्या' : 'Registration Plate'}
                </p>
                <p className="text-3xl font-mono font-bold tracking-wider text-cream-100 mt-0.5">
                  {currentSession.vehiclePlate}
                </p>
                <p className="text-sm text-cream-200 mt-1">
                  {currentSession.vehicleType}
                  {currentSession.model ? ` · ${currentSession.model}` : ''}
                  {currentSession.color ? ` · ${currentSession.color}` : ''}
                </p>
              </div>
            </div>

            {/* Right Location & Live Actions */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-cream-50">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-line">
                  <div>
                    <p className="text-xs text-ink-muted flex items-center gap-1.5 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-wine-700" />
                      {currentSession.facilityName}
                    </p>
                    <h3 className="text-2xl font-display font-semibold text-wine-900 mt-1">
                      {currentSession.floor === 'B1' ? 'Basement 1' : 'Basement 2'} ·{' '}
                      {currentSession.zone === 'ZA' ? 'Zone A' : 'Zone B'} · Slot{' '}
                      <span className="font-mono text-wine-700">
                        {String(currentSession.slotNumber).padStart(2, '0')}
                      </span>
                    </h3>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-ink-muted">{isHi ? 'स्लॉट टोकन' : 'Bay Token'}</p>
                    <p className="text-xl font-mono font-bold text-wine-700">
                      {currentSession.slotId}
                    </p>
                  </div>
                </div>

                {/* Structured Spec Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-line">
                  <div>
                    <p className="text-xs text-ink-muted">{t.common.row}</p>
                    <p className="text-sm font-bold text-wine-900 mt-0.5">{currentSession.row}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">{isHi ? 'पार्क का समय' : 'Parked At'}</p>
                    <p className="text-sm font-mono font-semibold text-ink mt-0.5 tabular-nums">
                      {new Date(currentSession.startTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">{t.find.liveDuration}</p>
                    <p className="text-sm font-mono font-bold text-wine-700 tabular-nums mt-0.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDuration(elapsedSeconds)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">{t.find.estFee}</p>
                    <p className="text-sm font-mono font-bold text-ok tabular-nums mt-0.5">
                      ₹{estimatedFee}
                    </p>
                  </div>
                </div>

                {/* Saved Bay Photo & Note */}
                {(currentSession.photoDataUrl || currentSession.note) && (
                  <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-cream-100 border border-line rounded-xl p-3">
                    {currentSession.photoDataUrl && (
                      <img
                        src={currentSession.photoDataUrl}
                        alt={`Parking bay photo for ${currentSession.slotId}`}
                        referrerPolicy="no-referrer"
                        className="w-full sm:w-24 h-16 object-cover rounded-lg border border-line shrink-0"
                      />
                    )}
                    <div className="text-xs space-y-0.5">
                      <p className="font-semibold text-wine-900">Saved Bay Note</p>
                      <p className="text-ink-soft">
                        {currentSession.note || 'Pillar reference photo attached at check-in.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    openNavigationForSession(currentSession.id);
                    navigate('/navigate');
                  }}
                  className="btn btn-primary w-full text-base font-bold shadow-lift py-3.5"
                >
                  <Navigation className="w-5 h-5" />
                  <span>{t.common.navigateToCar}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleWebShare(currentSession)}
                    className="btn btn-ghost text-xs py-2 px-3 min-h-[42px]"
                  >
                    {shareFeedback ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-ok" />
                        <span>{shareFeedback}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.common.shareLocation}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      buildShareText(currentSession)
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost text-xs py-2 px-3 min-h-[42px] border-ok text-ok hover:bg-ok-soft"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Share</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setShowTicket(true)}
                    className="btn btn-gold text-xs py-2 px-3 min-h-[42px]"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>{t.common.viewTicket}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Ticket Modal */}
      {showTicket && currentSession && (
        <DigitalTicketModal
          session={currentSession}
          onClose={() => setShowTicket(false)}
          onNavigate={() => {
            openNavigationForSession(currentSession.id);
            navigate('/navigate');
          }}
        />
      )}

      {/* Lost My Car / Valet Assistance Modal */}
      {showHelpModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Lost My Car Assistance"
        >
          <div className="w-full max-w-md card bg-cream-50 border border-gold-400 p-6 space-y-4 shadow-lift">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h3 className="text-lg font-display font-semibold text-wine-900 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-wine-700" />
                Lost My Car · Valet Assistance
              </h3>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="p-1 rounded-md text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-ink-soft leading-relaxed">
              {isHi
                ? 'गाड़ी नहीं मिल रही या QR कोड स्कैन करना भूल गए? हमारी बेसमेंट टीम तुरंत सहायता करेगी।'
                : 'Can’t locate your vehicle or forgot to scan a pillar code? Our basement attendants and security team can assist immediately.'}
            </p>

            <div className="space-y-2 text-xs bg-cream-100 border border-line rounded-xl p-4">
              <p className="text-wine-900 font-bold">
                1. Visit Central Lift Help Desk
              </p>
              <p className="text-ink-soft">
                Located beside the lift lobby on both Basement 1 and Basement 2.
              </p>
              <p className="text-wine-900 font-bold pt-2">
                2. Facility Control Line
              </p>
              <p className="text-wine-700 font-mono font-bold flex items-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5" />
                +91 755-400-1200 · Ext. 204
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowHelpModal(false);
                  openNavigationForSlot('B2-HELPDESK');
                  navigate('/navigate');
                }}
                className="btn btn-primary text-xs"
              >
                Route to Help Desk
              </button>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="btn btn-ghost text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
