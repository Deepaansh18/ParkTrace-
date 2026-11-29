import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { useNavigate } from 'react-router-dom';
import {
  Car,
  MapPin,
  QrCode,
  Camera,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Ticket,
  Upload,
  StopCircle,
  RotateCcw,
  Building2,
  Layers,
  Grid2x2,
  Hash,
  FileJson,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import { ASSETS } from '../data/seedData';
import type { ParkingSession, VehicleType } from '../types/parking';
import { normalizePlate, parseQrToken, type ParsedQrToken } from '../utils/parkingLogic';
import { qrColors } from '../theme/palette';
import { DigitalTicketModal } from './DigitalTicketModal';

const VEHICLE_TYPES: VehicleType[] = ['Car', 'SUV', 'EV', 'Bike'];
const SAMPLE_QR_TOKENS = ['B2-ZB-15', 'B1-ZA-05', 'B2-ZB-12', 'B2-ZA-18'];
const SAMPLE_JSON_QR_PAYLOAD = JSON.stringify({
  facilityName: 'DB City Mall · Smart Parking Complex',
  address: 'Hoshangabad Road, Zone-I, Maharana Pratap Nagar, Bhopal',
  floor: 'Basement 2',
  zone: 'Zone B',
  slot: 15,
});

export function ParkCarView() {
  const {
    slots,
    language,
    parkVehicle,
    openNavigationForSession,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Car');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');

  // Step 2: QR Scanning & Auto-Detected Parking Location State
  const [scannedLocation, setScannedLocation] = useState<ParsedQrToken | null>(null);
  const [manualQr, setManualQr] = useState('');
  const [qrError, setQrError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  const [slotQrPreviewUrl, setSlotQrPreviewUrl] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [note, setNote] = useState('');

  const [submitError, setSubmitError] = useState('');
  const [savedSession, setSavedSession] = useState<ParkingSession | null>(null);
  const [showTicketModal, setShowTicketModal] = useState(false);

  const scannedSlotObj = useMemo(
    () => (scannedLocation ? slots.find((s) => s.id === scannedLocation.slotId) || null : null),
    [slots, scannedLocation]
  );

  // Generate a scannable reference QR image with Maison brand colors (dark wine on ivory)
  const previewQrPayload = scannedLocation ? scannedLocation.slotId : 'B2-ZB-15';
  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(previewQrPayload, {
      width: 168,
      margin: 2,
      color: { dark: qrColors.fgColor, light: qrColors.bgColor },
    })
      .then((url) => {
        if (mounted) setSlotQrPreviewUrl(url);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [previewQrPayload]);

  const stopCameraScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors when scanner is already stopped
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  };

  useEffect(() => {
    return () => {
      void stopCameraScanner();
    };
  }, []);

  // Stop camera automatically if user navigates back to Step 1
  useEffect(() => {
    if (step !== 2 && cameraActive) {
      void stopCameraScanner();
    }
  }, [step, cameraActive]);

  const handleQrDecoded = (rawPayload: string) => {
    setQrError('');
    setSubmitError('');

    const parsed = parseQrToken(rawPayload);
    if (!parsed) {
      setScannedLocation(null);
      setQrError(
        isHi
          ? 'QR कोड अमान्य है। कृपया पिलर पर लगा QR स्कैन करें या टोकन लिखें जैसे B2-ZB-15।'
          : 'Unrecognized parking QR code. Scan a valid pillar QR or enter a token such as B2-ZB-15, B1-ZA-05, B2-ZB-12, or B2-ZA-18.'
      );
      return;
    }

    const foundSlot = slots.find((s) => s.id === parsed.slotId);
    if (!foundSlot) {
      setScannedLocation(null);
      setQrError(
        isHi
          ? `स्लॉट ${parsed.slotId} इस परिसर में मौजूद नहीं है।`
          : `Parking slot ${parsed.slotId} is not registered in this facility layout.`
      );
      return;
    }

    setScannedLocation(parsed);
    setManualQr(parsed.slotId);
  };

  const startCameraScanner = async () => {
    setCameraError('');
    setCameraStarting(true);

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const html5QrCode = new Html5Qrcode('wmc-qr-reader');
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          handleQrDecoded(decodedText);
          void stopCameraScanner();
        },
        () => {
          // Frame scanner callback
        }
      );
      setCameraActive(true);
    } catch (err: any) {
      console.error('ParkTrace camera initialization failed:', err);
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera could not start. Check browser permissions and camera availability.'
      );
      await stopCameraScanner();
    } finally {
      setCameraStarting(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleContinueToQrStep = () => {
    if (!vehiclePlate.trim()) {
      setSubmitError(isHi ? 'कृपया गाड़ी नंबर दर्ज करें।' : 'Please enter your vehicle license plate number.');
      return;
    }
    setSubmitError('');
    setStep(2);
  };

  const handleScanAgain = () => {
    setScannedLocation(null);
    setManualQr('');
    setQrError('');
    setSubmitError('');
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!vehiclePlate.trim()) {
      setSubmitError(isHi ? 'कृपया गाड़ी नंबर दर्ज करें।' : 'Please enter your vehicle registration plate.');
      setStep(1);
      return;
    }

    if (!scannedLocation) {
      setSubmitError(isHi ? 'कृपया पिलर कोड स्कैन करें या स्लॉट चुनें।' : 'Scan a parking pillar QR code or enter a QR token to detect your bay.');
      return;
    }

    const result = parkVehicle({
      vehiclePlate,
      vehicleType,
      model,
      color,
      facilityName: scannedLocation.facilityName,
      facilityAddress: scannedLocation.address,
      slotId: scannedLocation.slotId,
      photoDataUrl: photoDataUrl || undefined,
      note,
    });

    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    void stopCameraScanner();
    setSavedSession(result.session);
  };

  const handleResetForm = () => {
    void stopCameraScanner();
    setSavedSession(null);
    setVehiclePlate('');
    setVehicleType('Car');
    setModel('');
    setColor('');
    setScannedLocation(null);
    setManualQr('');
    setQrError('');
    setCameraError('');
    setPhotoDataUrl('');
    setNote('');
    setSubmitError('');
    setStep(1);
  };

  // ── Success Confirmation Screen ──
  if (savedSession) {
    return (
      <div className="max-w-2xl mx-auto py-4">
        <div className="card text-center p-6 sm:p-8 space-y-6 shadow-lift border border-line">
          <div className="w-16 h-16 rounded-full bg-ok-soft text-ok border border-ok/40 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
              {t.park.confirmedTitle}
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              {t.parkSaved.replace('{slot}', savedSession.slotId)}
            </p>
          </div>

          <div className="rounded-xl bg-cream-100 border border-line p-5 text-left space-y-4">
            <div className="pb-3 border-b border-line flex items-start gap-3">
              <Building2 className="w-5 h-5 text-wine-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-wine-900">{savedSession.facilityName}</p>
                {savedSession.facilityAddress && (
                  <p className="text-xs text-ink-muted mt-0.5">{savedSession.facilityAddress}</p>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-ink-muted">{isHi ? 'वाहन' : 'Vehicle'}</p>
                <p className="text-lg font-mono font-bold text-wine-900 mt-0.5">
                  {savedSession.vehiclePlate}
                </p>
                <p className="text-xs text-ink-soft mt-0.5">{savedSession.vehicleType}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{isHi ? 'पार्क किया गया स्लॉट' : 'Saved Bay'}</p>
                <p className="text-lg font-mono font-bold text-wine-700 mt-0.5">
                  {savedSession.slotId}
                </p>
                <p className="text-xs text-ink-soft mt-0.5">
                  {savedSession.floor === 'B1' ? 'Basement 1' : 'Basement 2'} ·{' '}
                  {savedSession.zone === 'ZA' ? 'Zone A' : 'Zone B'} · Slot{' '}
                  {String(savedSession.slotNumber).padStart(2, '0')}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">{isHi ? 'डिजिटल टिकट' : 'Ticket ID'}</p>
                <p className="text-sm font-mono font-semibold text-ok mt-1">
                  {savedSession.ticketId}
                </p>
                <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                  {new Date(savedSession.startTime).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowTicketModal(true)}
              className="btn btn-gold text-sm shadow-sm"
            >
              <Ticket className="w-4 h-4" />
              <span>{t.common.downloadTicket}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                openNavigationForSession(savedSession.id);
                navigate('/navigate');
              }}
              className="btn btn-primary text-sm shadow-sm"
            >
              <Navigation className="w-4 h-4" />
              <span>{t.common.navigateToCar}</span>
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="btn btn-ghost text-sm"
            >
              {isHi ? 'दूसरी गाड़ी पार्क करें' : 'Park Another Vehicle'}
            </button>
          </div>
        </div>

        {showTicketModal && (
          <DigitalTicketModal
            session={savedSession}
            onClose={() => setShowTicketModal(false)}
            onNavigate={() => {
              openNavigationForSession(savedSession.id);
              navigate('/navigate');
            }}
          />
        )}
      </div>
    );
  }

  // ── Two-Step Registration Form ──
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header & Step Indicator */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="badge-offline">
              <Sparkles size={13} className="text-wine-700" />
              {t.badgeAssistant}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
            {t.park.title}
          </h1>
          <p className="text-sm text-ink-soft mt-1">{t.park.subtitle}</p>
        </div>

        {/* 2-Step Indicator */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-pill bg-cream-100 border border-line self-start"
          role="tablist"
          aria-label="Parking registration steps"
        >
          {[
            { num: 1 as const, label: `1. ${t.park.step1}` },
            { num: 2 as const, label: `2. ${t.park.step2}` },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              role="tab"
              aria-selected={step === s.num}
              onClick={() => {
                if (s.num === 2) handleContinueToQrStep();
                else {
                  setSubmitError('');
                  setStep(1);
                }
              }}
              className={`px-4 py-1.5 rounded-pill text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                step === s.num
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleFinalSubmit} className="space-y-6">
        {/* STEP 1: VEHICLE DETAILS */}
        {step === 1 && (
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 card space-y-5">
              <div>
                <h3 className="text-lg font-display font-semibold text-wine-900 flex items-center gap-2">
                  <Car className="w-5 h-5 text-wine-600" />
                  Step 1 · {t.park.step1}
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  {isHi
                    ? 'गाड़ी नंबर और श्रेणी चुनें, फिर पिलर QR स्कैन करने के लिए आगे बढ़ें।'
                    : 'Enter license plate and vehicle type, then proceed to scan the pillar QR.'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="vehicle-plate-input"
                  className="block text-sm font-semibold text-ink mb-1.5"
                >
                  {t.park.plateLabel} <span className="text-wine-600">*</span>
                </label>
                <input
                  id="vehicle-plate-input"
                  type="text"
                  value={vehiclePlate}
                  onChange={(e) => {
                    setVehiclePlate(e.target.value.toUpperCase());
                    if (submitError) setSubmitError('');
                  }}
                  placeholder={t.park.platePlaceholder}
                  required
                  className="field font-mono text-base tracking-wider uppercase"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span>Quick presets:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setVehiclePlate('MP04AB1234');
                      setVehicleType('EV');
                      setModel('Hyundai Ioniq 5');
                      setColor('Pearl White');
                      setSubmitError('');
                    }}
                    className="font-mono text-wine-700 hover:underline cursor-pointer"
                  >
                    MP04AB1234 (EV)
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setVehiclePlate('MP04XY9876');
                      setVehicleType('SUV');
                      setModel('Tata Safari');
                      setColor('Royal Gold');
                      setSubmitError('');
                    }}
                    className="font-mono text-wine-700 hover:underline cursor-pointer"
                  >
                    MP04XY9876 (SUV)
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-ink mb-2">
                  {t.park.vehicleType}
                </span>
                <div className="grid grid-cols-4 gap-2.5">
                  {VEHICLE_TYPES.map((vt) => (
                    <button
                      key={vt}
                      type="button"
                      onClick={() => setVehicleType(vt)}
                      className={`h-11 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                        vehicleType === vt
                          ? 'bg-wine-600 border-wine-600 text-cream-100 shadow-sm'
                          : 'bg-cream-100 border-line text-ink hover:bg-cream-200'
                      }`}
                    >
                      {vt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="vehicle-model-input"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    {t.park.modelLabel}
                  </label>
                  <input
                    id="vehicle-model-input"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. Honda City / Creta"
                    className="field"
                  />
                </div>
                <div>
                  <label
                    htmlFor="vehicle-color-input"
                    className="block text-sm font-semibold text-ink mb-1.5"
                  >
                    {t.park.colorLabel}
                  </label>
                  <input
                    id="vehicle-color-input"
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Pearl White"
                    className="field"
                  />
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-bad-soft border border-bad/35 text-xs text-bad flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-bad" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleContinueToQrStep}
                  className="btn btn-primary text-sm shadow-sm"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{isHi ? 'QR स्कैन के लिए आगे बढ़ें' : 'Proceed to Scan Parking QR'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Vehicle Live Pass Preview Card */}
            <div className="lg:col-span-5 card-wine overflow-hidden flex flex-col justify-between p-0 border border-gold-400/40">
              <div className="relative h-56 lg:h-64 bg-wine-950">
                <img
                  src={vehicleType === 'SUV' ? ASSETS.suv : ASSETS.sedan}
                  alt="Selected vehicle preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-wine-950 via-transparent to-transparent" />
              </div>
              <div className="p-6 space-y-3">
                <p className="text-xs font-semibold text-gold-300 uppercase tracking-wider">
                  Live Pass Preview
                </p>
                <p className="text-2xl font-mono font-bold tracking-wider text-cream-100">
                  {vehiclePlate ? normalizePlate(vehiclePlate) : 'MP04 ••••'}
                </p>
                <p className="text-sm text-cream-200">
                  {vehicleType}
                  {model ? ` · ${model}` : ''}
                  {color ? ` · ${color}` : ''}
                </p>
                <p className="text-xs text-cream-300 pt-2 border-t border-gold-400/30">
                  {isHi
                    ? 'अगला कदम: खंभे पर लगा QR कोड स्कैन कीजिए या स्लॉट नंबर दर्ज कीजिए।'
                    : 'Next: Scan the QR code mounted at your pillar to detect your bay automatically.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: SCAN PARKING QR & CONFIRM LOCATION */}
        {step === 2 && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left: Camera Scanner + Manual Token */}
            <div className="lg:col-span-6 card space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-display font-semibold text-wine-900 flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-wine-600" />
                    Step 2 · Scan Parking QR
                  </h3>
                  <p className="text-xs text-ink-muted mt-1">
                    Point your camera at the pillar QR plaque, or pick a test token below.
                  </p>
                </div>

                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCameraScanner}
                    disabled={cameraStarting}
                    className="btn btn-gold text-xs py-2 px-3.5 min-h-[40px] shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{cameraStarting ? 'Opening Camera...' : 'Open Camera Scanner'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void stopCameraScanner()}
                    className="btn btn-ghost text-xs py-2 px-3.5 min-h-[40px] text-bad border-bad"
                  >
                    <StopCircle className="w-4 h-4" />
                    <span>Stop Camera</span>
                  </button>
                )}
              </div>

              {(cameraActive || cameraStarting) ? (
                <div className="rounded-2xl overflow-hidden bg-cream-100 border border-wine-600 p-3 space-y-2">
                  <div id="wmc-qr-reader" className="w-full max-w-sm mx-auto rounded-lg overflow-hidden" />
                  <p className="text-[11px] text-center text-ink-muted">
                    Align the pillar QR code inside the frame. Detection happens automatically.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-cream-100 border border-dashed border-line p-5 flex flex-col sm:flex-row items-center gap-5">
                  <div className="w-28 h-28 rounded-xl bg-white p-2 shrink-0 flex items-center justify-center shadow-md border border-line">
                    {slotQrPreviewUrl ? (
                      <img
                        src={slotQrPreviewUrl}
                        alt={`Reference QR code for ${previewQrPayload}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <QrCode className="w-12 h-12 text-wine-900" />
                    )}
                  </div>
                  <div className="space-y-1.5 text-center sm:text-left">
                    <p className="text-sm font-semibold text-wine-900">
                      Pillar QR Code Simulator
                    </p>
                    <p className="text-xs text-ink-soft leading-relaxed">
                      Tap <span className="font-semibold">Open Camera Scanner</span> or tap one of the instant test tokens below.
                    </p>
                    <p className="text-xs font-mono font-semibold text-wine-700">
                      Token: {previewQrPayload}
                    </p>
                  </div>
                </div>
              )}

              {cameraError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-warn-soft border border-warn/35 text-xs text-warn flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-warn" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Manual QR / Token Input */}
              <div className="space-y-2 pt-2 border-t border-line">
                <label
                  htmlFor="manual-qr-input"
                  className="block text-xs font-semibold text-ink"
                >
                  {t.park.manualTokenLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="manual-qr-input"
                    type="text"
                    value={manualQr}
                    onChange={(e) => setManualQr(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQrDecoded(manualQr);
                      }
                    }}
                    placeholder={t.park.manualTokenPlaceholder}
                    className="field flex-1 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleQrDecoded(manualQr)}
                    className="btn btn-gold text-xs py-2 px-4 shadow-sm"
                  >
                    {t.park.applyToken}
                  </button>
                </div>

                {/* Quick Test QR Tokens */}
                <div className="pt-2">
                  <p className="text-xs text-ink-muted mb-1.5">Quick tokens:</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {SAMPLE_QR_TOKENS.map((tok) => {
                      const slotRef = slots.find((s) => s.id === tok);
                      const isSelected = scannedLocation?.slotId === tok;
                      return (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => handleQrDecoded(tok)}
                          className={`px-3 py-1.5 rounded-lg border font-mono text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-wine-600 border-wine-600 text-cream-100 shadow-sm'
                              : 'bg-cream-100 border-line text-ink hover:bg-gold-100'
                          }`}
                        >
                          <span>{tok}</span>
                          <span
                            className={`ml-1.5 text-[10px] font-sans font-semibold ${
                              slotRef?.occupied ? 'text-bad' : 'text-ok'
                            }`}
                          >
                            {slotRef?.occupied ? 'Taken' : 'Free'}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleQrDecoded(SAMPLE_JSON_QR_PAYLOAD)}
                      className="px-3 py-1.5 rounded-lg bg-cream-100 border border-line hover:bg-gold-100 text-xs font-medium text-wine-700 flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      <span>JSON QR</span>
                    </button>
                  </div>
                </div>
              </div>

              {qrError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-bad-soft border border-bad/35 text-xs text-bad flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-bad" />
                  <span>{qrError}</span>
                </div>
              )}

              <div className="pt-2 border-t border-line flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    void stopCameraScanner();
                    setSubmitError('');
                    setStep(1);
                  }}
                  className="btn btn-ghost text-xs py-1.5 px-3 min-h-[38px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Vehicle Details</span>
                </button>
                <span className="text-xs font-mono font-semibold text-wine-900">
                  {normalizePlate(vehiclePlate)} · {vehicleType}
                </span>
              </div>
            </div>

            {/* Right: Detected Location Card & Confirm Button */}
            <div className="lg:col-span-6 card space-y-5">
              {!scannedLocation ? (
                <div className="py-10 px-4 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-cream-100 border border-line text-wine-700 flex items-center justify-center mx-auto shadow-sm">
                    <MapPin className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5 max-w-sm mx-auto">
                    <h4 className="text-base font-display font-semibold text-wine-900">
                      Awaiting Parking Pillar Code
                    </h4>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      Scan the pillar code or choose a token to automatically capture your facility, floor, zone, and slot number.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3 pb-2 border-b border-line">
                    <div>
                      <h4 className="text-lg font-display font-semibold text-wine-900 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-ok" />
                        Location Detected
                      </h4>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {scannedLocation.source === 'json' ? 'Structured JSON code' : 'Pillar code'}
                      </p>
                    </div>
                    <span className="font-mono text-base font-bold text-wine-700">
                      {scannedLocation.slotId}
                    </span>
                  </div>

                  {scannedSlotObj?.occupied && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-bad-soft border border-bad/35 text-xs text-bad flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">Slot {scannedLocation.slotId} is already occupied</p>
                        <p className="mt-0.5">
                          Please scan an available bay code (e.g. B2-ZB-15).
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-cream-100 border border-line divide-y divide-line">
                    <div className="p-3.5 flex items-start gap-3">
                      <Building2 className="w-4 h-4 text-wine-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">
                          Facility
                        </p>
                        <p className="text-sm font-semibold text-wine-900">
                          {scannedLocation.facilityName}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-line">
                      <div className="p-3">
                        <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">
                          Floor
                        </p>
                        <p className="text-sm font-semibold text-wine-900 mt-0.5">
                          {scannedLocation.floor === 'B1' ? 'Basement 1' : 'Basement 2'}
                        </p>
                      </div>
                      <div className="p-3">
                        <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">
                          Zone
                        </p>
                        <p className="text-sm font-semibold text-wine-900 mt-0.5">
                          {scannedLocation.zone === 'ZA' ? 'Zone A' : 'Zone B'}
                        </p>
                      </div>
                      <div className="p-3">
                        <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">
                          Slot
                        </p>
                        <p className="text-sm font-mono font-bold text-wine-700 mt-0.5">
                          {String(scannedLocation.slotNumber).padStart(2, '0')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Optional Photo & Landmark Note */}
                  <div className="grid sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        {t.park.photoLabel}
                      </label>
                      <label className="h-10 px-3 rounded-xl bg-cream-100 border border-dashed border-line hover:border-wine-600 text-xs text-ink flex items-center justify-center gap-2 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-wine-700" />
                        <span>{photoDataUrl ? 'Change Photo' : 'Attach Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        {t.park.noteLabel}
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={t.park.notePlaceholder}
                        className="field text-xs min-h-[40px]"
                      />
                    </div>
                  </div>

                  {photoDataUrl && (
                    <img
                      src={photoDataUrl}
                      alt="Parking spot photo preview"
                      className="h-24 w-full object-cover rounded-xl border border-line"
                    />
                  )}

                  {submitError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-bad-soft border border-bad/35 text-xs text-bad flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-bad" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="pt-2 flex flex-col sm:flex-row items-stretch gap-3">
                    <button
                      type="button"
                      onClick={handleScanAgain}
                      className="btn btn-ghost text-sm"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Scan Again</span>
                    </button>

                    <button
                      type="submit"
                      disabled={Boolean(scannedSlotObj?.occupied)}
                      className="btn btn-primary flex-1 text-sm shadow-lift disabled:opacity-45"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.park.saveLocation}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
