import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Car,
  Navigation,
  Clock,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Zap,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';

export function OverviewView() {
  const {
    slots,
    sessions,
    language,
    parkVehicle,
    openNavigationForSession,
    openNavigationForSlot,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const [inputSlot, setInputSlot] = useState('');
  const [saveStatus, setSaveStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Active parked session
  const activeSessions = useMemo(() => sessions.filter((s) => s.status === 'active'), [sessions]);
  const currentParked = activeSessions[0] || null;

  // Selected or active slot on the mini map
  const activeSlotId = currentParked ? currentParked.slotId : 'B2-ZA-14';

  // Generate 30 slots for the showcase map grid (matching the Maison theme preview)
  const previewSlots = useMemo(() => {
    // 30 sample slots with various statuses
    const types: Array<'taken' | 'free' | 'ev'> = [
      'taken', 'free', 'taken', 'taken', 'free', 'ev', 'taken', 'free', 'free', 'taken'
    ];
    return Array.from({ length: 30 }, (_, i) => {
      const slotNum = i + 1;
      const formattedNum = String(slotNum).padStart(2, '0');
      const id = `B2-ZA-${formattedNum}`;
      const defaultType = types[(i * 7 + 3) % 10];
      const isYours = id === (currentParked?.slotId || 'B2-ZA-14');
      return {
        id,
        label: `A-${formattedNum}`,
        status: isYours ? 'yours' : defaultType,
      };
    });
  }, [currentParked]);

  const handleQuickSave = (slotToSave: string) => {
    const trimmed = slotToSave.trim().toUpperCase();
    if (!trimmed) return;

    // Normalise e.g. A-14 to B2-ZA-14
    let targetId = trimmed;
    if (/^[A-B]-?\d+$/i.test(trimmed)) {
      const match = trimmed.replace('-', '').match(/^([AB])(\d+)$/i);
      if (match) {
        const zone = match[1].toUpperCase() === 'A' ? 'ZA' : 'ZB';
        const num = String(parseInt(match[2], 10)).padStart(2, '0');
        targetId = `B2-${zone}-${num}`;
      }
    }

    const res = parkVehicle({
      vehiclePlate: 'MP04MYCAR',
      vehicleType: 'Car',
      slotId: targetId,
      facilityName: 'DB City Mall · Smart Parking Complex',
      note: 'Saved via Quick Spot Saver',
    });

    if (res.ok) {
      setSaveStatus({
        ok: true,
        msg: isHi
          ? `गाड़ी सफलतापूर्वक ${targetId} में दर्ज हो गई!`
          : `Saved! Your car is registered in slot ${targetId}.`,
      });
      setInputSlot('');
      setTimeout(() => setSaveStatus(null), 4000);
    } else {
      setSaveStatus({
        ok: false,
        msg: res.error || (isHi ? 'यह स्लॉट उपलब्ध नहीं है।' : 'Unable to reserve this slot.'),
      });
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* ── Hero Section (with curved burgundy background SVG) ── */}
      <section className="relative isolation-auto overflow-hidden rounded-card bg-cream-100 shadow-lift">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full -z-10 hidden md:block"
        >
          <defs>
            <radialGradient id="wp" cx="0" cy="0" r="1.2">
              <stop offset="0%" stopColor="#3D0C14" />
              <stop offset="45%" stopColor="#2B0609" />
              <stop offset="100%" stopColor="#130305" />
            </radialGradient>
          </defs>
          <path d="M0 0 H64 C 56 30, 52 55, 46 80 L 43 100 H0 Z" fill="url(#wp)" />
          <path
            d="M64 0 C 56 30, 52 55, 46 80 L 43 100"
            fill="none"
            stroke="#CDAA74"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-8 p-6 sm:p-10 md:p-14 text-cream-100 bg-wine-panel md:bg-transparent">
          <div className="on-wine">
            <span className="badge-offline mb-4 inline-flex items-center gap-1.5">
              <Sparkles size={14} className="text-wine-700" />
              {t.badgeAssistant}
            </span>
            <h1 className="text-cream-100 text-3xl sm:text-4xl lg:text-5xl font-display font-semibold mt-2 leading-tight">
              {t.heroTitle}
            </h1>
            <hr className="hairline my-5 max-w-xs" />
            <p className="text-cream-200 text-base sm:text-lg max-w-md leading-relaxed">
              {t.heroSub}
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <button
                type="button"
                onClick={() => navigate('/park')}
                className="btn btn-gold"
              >
                <Car size={18} />
                <span>{t.ctaPark}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentParked) {
                    openNavigationForSession(currentParked.id);
                    navigate('/navigate');
                  } else {
                    navigate('/find');
                  }
                }}
                className="btn btn-ghost"
              >
                <Navigation size={18} />
                <span>{t.ctaFind}</span>
              </button>
            </div>
          </div>

          {/* Aside Card: Your car right now */}
          <aside className="self-end bg-cream-100/95 border border-gold-400/60 rounded-card p-6 text-ink shadow-lift backdrop-blur-sm">
            <small className="text-ink-muted uppercase tracking-wider text-xs font-semibold block">
              {isHi ? 'आपकी वर्तमान गाड़ी' : 'Your car right now'}
            </small>
            <div className="font-display font-bold text-2xl sm:text-3xl text-wine-700 my-1">
              {currentParked
                ? `${currentParked.floor === 'B1' ? 'Basement 1' : 'Basement 2'} · ${
                    currentParked.zone === 'ZA' ? 'Zone A' : 'Zone B'
                  } · ${currentParked.slotId}`
                : 'Basement 2 · Zone A · A-14'}
            </div>
            <div className="text-sm text-ink-soft leading-relaxed mt-1">
              {isHi
                ? 'लिफ्ट से लगभग 90 मीटर। हरे पिलर के पास बाएँ मुड़ें।'
                : 'About 90 metres from the central lift. Turn left at the green pillar.'}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="badge-sim">{t.badgeSim}</span>
              {currentParked && (
                <button
                  type="button"
                  onClick={() => {
                    openNavigationForSession(currentParked.id);
                    navigate('/navigate');
                  }}
                  className="text-xs font-semibold text-wine-700 hover:text-wine-900 underline flex items-center gap-1"
                >
                  <span>{isHi ? 'दिशा-निर्देश देखें' : 'View directions'}</span>
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* ── 3-Column Stats Grid ── */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card">
          <div className="text-ink-muted text-sm font-medium">
            {isHi ? 'आज का औसत खोज समय' : 'Average search time today'}
          </div>
          <div className="font-display font-bold text-4xl sm:text-5xl text-wine-700 my-2">
            3 min
          </div>
          <div className="text-ink-soft text-sm">
            {isHi
              ? 'बिना गाइडेंस के आमतौर पर 9 मिनट से घटकर 3 मिनट।'
              : 'Down from a typical 9 minutes without indoor guidance.'}
          </div>
          <div className="mt-4">
            <span className="badge-sim">{t.badgeSim}</span>
          </div>
        </div>

        <div className="card-wine">
          <div className="text-gold-300 text-sm font-medium">
            {isHi ? 'गाड़ियाँ वापस पहुँचाई गईं' : 'Cars guided back'}
          </div>
          <div className="font-display font-bold text-4xl sm:text-5xl text-cream-100 my-2">
            128
          </div>
          <div className="text-cream-300 text-sm">
            {isHi ? 'आज सुबह परिसर खुलने के बाद से।' : 'Since opening this morning.'}
          </div>
          <div className="mt-4">
            <span className="badge-sim">{t.badgeSim}</span>
          </div>
        </div>

        <div className="card">
          <div className="text-ink-muted text-sm font-medium">
            {isHi ? 'अभी खाली स्लॉट' : 'Slots free right now'}
          </div>
          <div className="font-display font-bold text-4xl sm:text-5xl text-wine-700 my-2">
            47
          </div>
          <div className="text-ink-soft text-sm">
            {isHi
              ? 'सर्वाधिक जगह बेसमेंट 2, ज़ोन B में उपलब्ध है।'
              : 'Most space is in Basement 2, Zone B.'}
          </div>
          <div className="mt-4">
            <span className="badge-sim">{t.badgeSim}</span>
          </div>
        </div>
      </section>

      {/* ── Interactive Map / Slot Picker ── */}
      <section className="card space-y-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
            {t.parkTitle}
          </h2>
          <p className="text-ink-soft text-sm sm:text-base mt-1">
            {t.parkHint}
          </p>
        </div>

        {/* 30-slot Grid Preview */}
        <div
          className="grid grid-cols-5 sm:grid-cols-10 gap-2 p-3 bg-cream-100 rounded-xl border border-line"
          role="img"
          aria-label="Interactive parking basement slot grid"
        >
          {previewSlots.map((slot) => {
            let colorClasses = 'bg-[#D6C3AE] border-[#6B5548]'; // taken
            if (slot.status === 'free') colorClasses = 'bg-[#E6EDD9] border-[#4F6B3A] hover:scale-105';
            else if (slot.status === 'ev') colorClasses = 'bg-[#F3E8D2] border-[#97753F] border-dashed';
            else if (slot.status === 'yours') colorClasses = 'bg-[#7A1F2B] border-[#CDAA74] border-2 shadow-sm scale-105';

            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => {
                  if (slot.status === 'free' || slot.status === 'ev') {
                    handleQuickSave(slot.id);
                  } else if (slot.status === 'yours') {
                    if (currentParked) openNavigationForSession(currentParked.id);
                    navigate('/navigate');
                  }
                }}
                title={`Slot ${slot.label} · Status: ${slot.status}`}
                className={`aspect-[1/1.4] rounded-md border text-[11px] font-mono font-medium flex flex-col items-center justify-center transition-transform cursor-pointer ${colorClasses}`}
              >
                <span>{slot.label}</span>
                {slot.status === 'yours' && <span className="text-[9px] text-gold-300">You</span>}
                {slot.status === 'ev' && <span className="text-[9px] text-[#97753F]">⚡</span>}
              </button>
            );
          })}
        </div>

        {/* Map Legend */}
        <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-ink-soft pt-1">
          <span className="flex items-center gap-1.5">
            <i className="w-3.5 h-3.5 rounded bg-[#E6EDD9] border border-[#4F6B3A] inline-block" />
            {isHi ? 'उपलब्ध (Free)' : 'Free'}
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-3.5 h-3.5 rounded bg-[#D6C3AE] border border-[#6B5548] inline-block" />
            {isHi ? 'व्यस्त (Taken)' : 'Taken'}
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-3.5 h-3.5 rounded bg-[#F3E8D2] border border-[#97753F] border-dashed inline-block" />
            {isHi ? 'EV चार्जिंग' : 'EV charging'}
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-3.5 h-3.5 rounded bg-[#7A1F2B] border-2 border-[#CDAA74] inline-block" />
            {isHi ? 'आपकी गाड़ी (Your car)' : 'Your car'}
          </span>
        </div>

        {/* Quick Slot Input Row */}
        <div className="flex flex-col sm:flex-row items-stretch gap-3 pt-2">
          <input
            type="text"
            value={inputSlot}
            onChange={(e) => setInputSlot(e.target.value)}
            placeholder={isHi ? 'या स्लॉट नंबर लिखें, उदा. A-14' : 'Or type a slot, e.g. A-14 or B2-ZB-12'}
            aria-label="Slot number"
            className="field max-w-sm"
          />
          <button
            type="button"
            onClick={() => handleQuickSave(inputSlot)}
            className="btn btn-primary"
          >
            <CheckCircle2 size={18} />
            <span>{isHi ? 'मेरी जगह सेव करें' : 'Save my spot'}</span>
          </button>
        </div>

        {saveStatus && (
          <div
            className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
              saveStatus.ok
                ? 'bg-ok-soft text-ok border border-ok/30'
                : 'bg-bad-soft text-bad border border-bad/30'
            }`}
          >
            {saveStatus.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{saveStatus.msg}</span>
          </div>
        )}
      </section>

      {/* ── Problem → Solution → Impact Narrative ── */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card">
          <div className="flex items-center gap-2 text-wine-700 font-semibold text-sm uppercase tracking-wider">
            <AlertCircle size={16} />
            <span>{t.problemTitle}</span>
          </div>
          <p className="mt-3 text-ink-soft leading-relaxed text-base">
            {t.problemBody}
          </p>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 text-ok font-semibold text-sm uppercase tracking-wider">
            <CheckCircle2 size={16} />
            <span>{t.solutionTitle}</span>
          </div>
          <p className="mt-3 text-ink-soft leading-relaxed text-base">
            {t.solutionBody}
          </p>
        </div>
      </section>
    </div>
  );
}
