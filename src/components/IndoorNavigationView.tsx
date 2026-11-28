import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Navigation,
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  LocateFixed,
  Compass,
  Accessibility,
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  ArrowUpDown,
  MapPin,
  CheckCircle2,
  Satellite,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Cuboid,
  Map as MapIcon,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import type { FloorId, TurnInstruction } from '../types/parking';
import {
  FACILITY_GRAPH,
  findShortestPath,
  getInstructionText,
  PIXELS_PER_METER,
  STARTING_CHECKPOINTS,
  WALK_SPEED_MPS,
} from '../utils/dijkstra';
import { IndoorParkingMap } from './IndoorParkingMap';
import { speakInstruction, stopSpeaking } from '../utils/speech';

export function IndoorNavigationView() {
  const {
    slots,
    sessions,
    language,
    settings,
    updateSettings,
    navTargetSlotId,
    navTargetSessionId,
    endParkingSession,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';

  const activeSessions = useMemo(
    () => sessions.filter((s) => s.status === 'active'),
    [sessions]
  );

  const initialDest = navTargetSlotId || activeSessions[0]?.slotId || 'B2-ZB-12';
  const initialFloor: FloorId = initialDest.startsWith('B1') ? 'B1' : 'B2';

  const [startNodeId, setStartNodeId] = useState<string>(`${initialFloor}-LIFT-MAIN`);
  const [destinationId, setDestinationId] = useState<string>(initialDest);
  const [preferLift, setPreferLift] = useState<boolean>(true);
  const [viewFloor, setViewFloor] = useState<FloorId>(initialFloor);
  const [zoom, setZoom] = useState<number>(1);
  const [isometricView, setIsometricView] = useState<boolean>(true);
  const [controlsOpen, setControlsOpen] = useState<boolean>(false);
  const [stepsExpanded, setStepsExpanded] = useState<boolean>(false);

  // Navigation playback state
  const [navState, setNavState] = useState<'idle' | 'running' | 'paused' | 'arrived'>('idle');
  const [progressIndex, setProgressIndex] = useState<number>(0);

  // Outdoor GPS state
  const [gpsState, setGpsState] = useState<
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'granted'; lat: number; lng: number; accuracy: number }
    | { status: 'denied'; reason: string }
  >({ status: 'idle' });

  const lastSpokenStepRef = useRef<string>('');

  // Sync if user clicked "Navigate to My Car" for a new vehicle
  useEffect(() => {
    if (navTargetSlotId) {
      setDestinationId(navTargetSlotId);
      const fl: FloorId = navTargetSlotId.startsWith('B1') ? 'B1' : 'B2';
      setViewFloor(fl);
      setStartNodeId(`${fl}-LIFT-MAIN`);
      setNavState('idle');
      setProgressIndex(0);
    }
  }, [navTargetSlotId]);

  const targetSession = useMemo(() => {
    if (navTargetSessionId) {
      const byId = sessions.find((s) => s.id === navTargetSessionId);
      if (byId && byId.slotId === destinationId) return byId;
    }
    return activeSessions.find((s) => s.slotId === destinationId) || null;
  }, [navTargetSessionId, sessions, activeSessions, destinationId]);

  const route = useMemo(
    () =>
      findShortestPath(startNodeId, destinationId, {
        accessibilityMode: settings.accessibilityMode,
        preferLift,
      }),
    [startNodeId, destinationId, settings.accessibilityMode, preferLift]
  );

  // Reset progress if route changes
  useEffect(() => {
    setProgressIndex(0);
    setNavState('idle');
    lastSpokenStepRef.current = '';
  }, [startNodeId, destinationId, settings.accessibilityMode, preferLift]);

  // Simulated indoor walking progression along Dijkstra nodes
  useEffect(() => {
    if (navState !== 'running' || !route) return;
    const maxIdx = route.nodes.length - 1;
    if (progressIndex >= maxIdx) {
      setNavState('arrived');
      return;
    }

    const interval = window.setInterval(() => {
      setProgressIndex((prev) => {
        const next = prev + 1;
        if (next >= maxIdx) {
          setNavState('arrived');
          return maxIdx;
        }
        return next;
      });
    }, 950);

    return () => window.clearInterval(interval);
  }, [navState, route, progressIndex]);

  const currentNode =
    route?.nodes[Math.min(progressIndex, (route?.nodes.length || 1) - 1)] ||
    FACILITY_GRAPH.nodes[startNodeId];
  const nextNode =
    route && progressIndex < route.nodes.length - 1
      ? route.nodes[progressIndex + 1]
      : currentNode;

  // Follow floor changes automatically
  useEffect(() => {
    if (navState === 'running' && currentNode && currentNode.floor !== viewFloor) {
      setViewFloor(currentNode.floor);
    }
  }, [navState, currentNode, viewFloor]);

  const headingDeg = useMemo(() => {
    if (!currentNode || !nextNode || currentNode.id === nextNode.id) return 0;
    const dx = nextNode.x - currentNode.x;
    const dy = nextNode.y - currentNode.y;
    return Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90);
  }, [currentNode, nextNode]);

  const remainingDistanceMeters = useMemo(() => {
    if (!route || route.nodes.length <= 1) return 0;
    let total = 0;
    for (let i = progressIndex; i < route.nodes.length - 1; i++) {
      const a = route.nodes[i];
      const b = route.nodes[i + 1];
      if (a.floor !== b.floor) {
        total += 12;
      } else {
        total += Math.hypot(b.x - a.x, b.y - a.y) / PIXELS_PER_METER;
      }
    }
    return Math.round(total);
  }, [route, progressIndex]);

  const remainingSeconds = Math.max(
    0,
    Math.round(remainingDistanceMeters / WALK_SPEED_MPS)
  );

  const activeInstructionIndex = useMemo(() => {
    if (!route || route.instructions.length === 0) return 0;
    if (navState === 'arrived') return route.instructions.length - 1;
    for (let idx = 0; idx < route.instructions.length; idx++) {
      const instNodeIdx = route.nodes.findIndex(
        (n) => n.id === route.instructions[idx].nodeId
      );
      if (instNodeIdx >= progressIndex) {
        if (idx === 0 && progressIndex > 0 && route.instructions.length > 1) {
          return 1;
        }
        return idx;
      }
    }
    return route.instructions.length - 1;
  }, [route, progressIndex, navState]);

  const activeInstruction: TurnInstruction | null =
    route?.instructions[activeInstructionIndex] || null;

  // Speak aloud
  useEffect(() => {
    if ((navState === 'running' || navState === 'arrived') && activeInstruction) {
      const key = `${activeInstruction.id}-${language}-${navState}`;
      if (lastSpokenStepRef.current !== key) {
        lastSpokenStepRef.current = key;
        const copy = getInstructionText(activeInstruction, language);
        speakInstruction(`${copy.title}. ${copy.sub}`, language, settings.voiceGuidance);
      }
    }
  }, [navState, activeInstruction, language, settings.voiceGuidance]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const handleStartOrResume = () => {
    if (navState === 'arrived') {
      setProgressIndex(0);
    }
    if (currentNode) setViewFloor(currentNode.floor);
    setNavState('running');
  };

  const handleStop = () => {
    setNavState('idle');
    setProgressIndex(0);
    stopSpeaking();
  };

  const handleRequestOutdoorGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsState({
        status: 'denied',
        reason: 'Geolocation API not supported in this browser.',
      });
      return;
    }
    setGpsState({ status: 'loading' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsState({
          status: 'granted',
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        setGpsState({
          status: 'denied',
          reason:
            err.code === 1
              ? 'Location permission denied. Using indoor checkpoint positioning.'
              : 'Outdoor GPS unavailable indoors. Using indoor checkpoint positioning.',
        });
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const renderTurnIcon = (action?: TurnInstruction['action']) => {
    switch (action) {
      case 'left':
        return <CornerUpLeft className="w-6 h-6" />;
      case 'right':
        return <CornerUpRight className="w-6 h-6" />;
      case 'lift':
      case 'stairs':
        return <ArrowUpDown className="w-6 h-6" />;
      case 'arrive':
        return <Flag className="w-6 h-6 text-gold-300" />;
      default:
        return <ArrowUp className="w-6 h-6" />;
    }
  };

  const activeCopy = activeInstruction
    ? getInstructionText(activeInstruction, language)
    : { title: 'Select a destination bay', sub: 'Choose a vehicle or bay on the map.' };

  const etaLabel =
    remainingSeconds >= 60
      ? `${Math.floor(remainingSeconds / 60)}m ${remainingSeconds % 60}s`
      : `${remainingSeconds}s`;

  return (
    <div className="flex-1 flex flex-col space-y-4 max-w-6xl mx-auto select-none">
      {/* Wayfinding Top HUD */}
      <div className="card bg-cream-50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-soft border border-line">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-wine-600 text-cream-100 flex items-center justify-center shrink-0 shadow-md">
            {renderTurnIcon(activeInstruction?.action)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-wine-700">
              <span>{viewFloor === 'B1' ? t.common.basement1 : t.common.basement2}</span>
              <span>·</span>
              <span className="font-mono text-wine-900 font-bold">
                {targetSession ? `${targetSession.vehiclePlate} → ` : ''}
                {destinationId}
              </span>
              {route?.isStepFree && (
                <>
                  <span>·</span>
                  <span className="text-ok font-semibold">{t.common.stepFree}</span>
                </>
              )}
            </div>
            <p className="text-base sm:text-lg font-display font-semibold text-wine-900 truncate mt-0.5">
              {activeCopy.title}
            </p>
            <p className="text-xs text-ink-muted truncate">{activeCopy.sub}</p>
          </div>
        </div>

        {/* Distance Remaining & Controls */}
        <div className="flex items-center gap-4 sm:gap-6 shrink-0">
          <div className="text-right">
            <p className="text-[11px] text-ink-muted uppercase tracking-wider font-semibold">
              {t.navigation.remaining}
            </p>
            <p className="text-base sm:text-xl font-mono font-bold text-wine-900 tabular-nums">
              {remainingDistanceMeters} m
            </p>
          </div>
          <div className="h-8 w-px bg-line" />
          <div className="text-right">
            <p className="text-[11px] text-ink-muted uppercase tracking-wider font-semibold">
              {t.navigation.eta}
            </p>
            <p className="text-base sm:text-xl font-mono font-bold text-gold-700 tabular-nums">
              {etaLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            className={`btn btn-ghost text-xs py-2 px-3.5 min-h-[40px] ${
              controlsOpen ? 'bg-gold-100 border-gold-400' : ''
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Options</span>
          </button>
        </div>
      </div>

      {/* Collapsible Options Drawer */}
      {controlsOpen && (
        <div className="card bg-cream-100 p-4 sm:p-5 border border-line">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="nav-start-select"
                className="block text-xs font-semibold text-wine-900 mb-1"
              >
                {t.navigation.startPoint}
              </label>
              <select
                id="nav-start-select"
                value={startNodeId}
                onChange={(e) => {
                  const val = e.target.value;
                  setStartNodeId(val);
                  setViewFloor(val.startsWith('B1') ? 'B1' : 'B2');
                }}
                className="field text-xs py-2"
              >
                {STARTING_CHECKPOINTS.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    {language === 'hi' ? cp.labelHi : cp.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="nav-dest-select"
                className="block text-xs font-semibold text-wine-900 mb-1"
              >
                {t.navigation.destination}
              </label>
              <select
                id="nav-dest-select"
                value={destinationId}
                onChange={(e) => {
                  const val = e.target.value;
                  setDestinationId(val);
                  setViewFloor(val.startsWith('B1') ? 'B1' : 'B2');
                }}
                className="field text-xs py-2"
              >
                <optgroup label="Active Tracked Vehicles">
                  {activeSessions.map((s) => (
                    <option key={s.id} value={s.slotId}>
                      {s.vehiclePlate} ({s.slotId} · {s.floor})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="All Basement Bays">
                  {slots.slice(0, 30).map((sl) => (
                    <option key={sl.id} value={sl.id}>
                      {sl.id} ({sl.floor} · {sl.zone})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Lift vs Stairs Toggle */}
            <div className="flex flex-col justify-end">
              <label className="text-xs font-semibold text-wine-900 mb-1.5 flex items-center gap-1.5">
                <Accessibility className="w-3.5 h-3.5 text-wine-700" />
                <span>Vertical Routing</span>
              </label>
              <div className="flex rounded-pill border border-line bg-cream-50 p-1">
                <button
                  type="button"
                  onClick={() => setPreferLift(true)}
                  className={`flex-1 py-1 rounded-pill text-xs font-semibold transition-colors cursor-pointer ${
                    preferLift ? 'bg-wine-600 text-cream-100 shadow-sm' : 'text-ink-muted'
                  }`}
                >
                  Lift (Step-free)
                </button>
                <button
                  type="button"
                  onClick={() => setPreferLift(false)}
                  className={`flex-1 py-1 rounded-pill text-xs font-semibold transition-colors cursor-pointer ${
                    !preferLift ? 'bg-wine-600 text-cream-100 shadow-sm' : 'text-ink-muted'
                  }`}
                >
                  Stairs
                </button>
              </div>
            </div>

            {/* GPS Diagnostic */}
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={handleRequestOutdoorGps}
                className="btn btn-ghost text-xs py-2 px-3 min-h-[42px]"
              >
                <Satellite className="w-4 h-4 text-wine-700" />
                <span>Test Outdoor GPS</span>
              </button>
            </div>
          </div>

          {gpsState.status === 'granted' && (
            <p className="text-xs text-ok mt-3 flex items-center gap-1">
              <span className="badge-gps">{t.badgeGps}</span>
              Lat {gpsState.lat.toFixed(4)}, Lng {gpsState.lng.toFixed(4)} (±{gpsState.accuracy}m).
            </p>
          )}
          {gpsState.status === 'denied' && (
            <p className="text-xs text-ink-muted mt-3">
              <span className="badge-offline">{t.badgeIndoor}</span> {gpsState.reason}
            </p>
          )}
        </div>
      )}

      {/* Main Map Viewport & Floating Floor Controls */}
      <div className="relative min-h-[420px] lg:min-h-[540px] rounded-2xl overflow-hidden border border-line bg-wine-950 shadow-lift">
        <IndoorParkingMap
          floor={viewFloor}
          slots={slots}
          route={route}
          destinationSlotId={destinationId}
          userPosition={{
            x: currentNode?.x || 520,
            y: currentNode?.y || 568,
            floor: currentNode?.floor || viewFloor,
            headingDeg,
          }}
          zoom={zoom}
          highContrast={settings.accessibilityMode}
          isometric={isometricView}
          onSelectSlot={(slotId) => {
            setDestinationId(slotId);
            const fl: FloorId = slotId.startsWith('B1') ? 'B1' : 'B2';
            setViewFloor(fl);
          }}
          onSelectCheckpoint={(nodeId) => {
            setStartNodeId(nodeId);
          }}
        />

        {/* Floating Top Controls: Floor Switcher */}
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
          <div className="flex rounded-pill bg-cream-100/90 backdrop-blur-md p-1 border border-gold-400/50 shadow-lift">
            <button
              type="button"
              onClick={() => setViewFloor('B1')}
              className={`px-3 py-1 rounded-pill text-xs font-semibold transition-colors cursor-pointer ${
                viewFloor === 'B1'
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.common.basement1}
            </button>
            <button
              type="button"
              onClick={() => setViewFloor('B2')}
              className={`px-3 py-1 rounded-pill text-xs font-semibold transition-colors cursor-pointer ${
                viewFloor === 'B2'
                  ? 'bg-wine-600 text-cream-100 shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.common.basement2}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsometricView((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/85 text-white border border-white/20 px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md hover:bg-slate-800 transition-colors"
            aria-label={isometricView ? 'Switch to top-down map' : 'Switch to 3D basement view'}
            title={isometricView ? 'Switch to 2D top view' : 'Switch to 3D perspective'}
          >
            {isometricView ? <MapIcon size={14} /> : <Cuboid size={14} />}
            {isometricView ? '3D VIEW' : '2D VIEW'}
          </button>
          <span className="badge-indoor bg-cream-100/90 text-wine-900 border border-gold-400/40 hidden md:inline-flex">
            {t.badgeIndoor}
          </span>
        </div>

        <div className="absolute top-[4.7rem] left-4 z-20 rounded-xl bg-slate-950/85 text-white border border-white/15 px-3 py-2 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-emerald-300 font-bold">
            <span className={`w-2 h-2 rounded-full ${navState === 'running' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            {navState === 'running' ? 'Indoor guidance active' : 'Basement demo map'}
          </div>
          <div className="text-xs text-white/75 mt-1">{viewFloor} · Sample facility layout</div>
        </div>

        {/* Floating Zoom & Sound Buttons */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))}
            className="w-9 h-9 rounded-full bg-cream-100/90 hover:bg-cream-100 text-ink border border-gold-400/50 flex items-center justify-center shadow-md cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))}
            className="w-9 h-9 rounded-full bg-cream-100/90 hover:bg-cream-100 text-ink border border-gold-400/50 flex items-center justify-center shadow-md cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            onClick={() =>
              updateSettings({ voiceGuidance: !settings.voiceGuidance })
            }
            className={`w-9 h-9 rounded-full flex items-center justify-center border shadow-md cursor-pointer ${
              settings.voiceGuidance
                ? 'bg-wine-600 text-cream-100 border-wine-600'
                : 'bg-cream-100/90 text-ink-muted border-line'
            }`}
            aria-label="Toggle voice guidance"
          >
            {settings.voiceGuidance ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>

        {/* Floating Bottom Navigation Action Bar */}
        <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-between gap-3 bg-cream-100/95 backdrop-blur-md p-3 rounded-2xl border border-gold-400/50 shadow-lift">
          <div className="flex items-center gap-2">
            {navState === 'idle' ? (
              <button
                type="button"
                onClick={handleStartOrResume}
                className="btn btn-primary text-sm py-2 px-5 min-h-[42px] shadow-sm"
              >
                <Play size={16} />
                <span>{t.navigation.startNav}</span>
              </button>
            ) : navState === 'running' ? (
              <button
                type="button"
                onClick={() => setNavState('paused')}
                className="btn btn-gold text-sm py-2 px-5 min-h-[42px] shadow-sm"
              >
                <Pause size={16} />
                <span>{t.navigation.pauseNav}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartOrResume}
                className="btn btn-primary text-sm py-2 px-5 min-h-[42px] shadow-sm"
              >
                <Play size={16} />
                <span>{t.navigation.resumeNav}</span>
              </button>
            )}

            {navState !== 'idle' && (
              <button
                type="button"
                onClick={handleStop}
                className="btn btn-ghost text-sm py-2 px-4 min-h-[42px]"
              >
                <Square size={14} />
                <span>{t.navigation.stopNav}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setStepsExpanded((e) => !e)}
            className="text-xs font-semibold text-wine-900 hover:text-wine-700 flex items-center gap-1 cursor-pointer"
          >
            <span>{route?.instructions.length || 0} turn steps</span>
            {stepsExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Arrival Celebration Banner */}
      {navState === 'arrived' && (
        <div className="card bg-ok-soft border border-ok/40 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-ok text-cream-100 flex items-center justify-center shrink-0">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h3 className="text-lg font-display font-semibold text-ink">
                {t.findArrived}
              </h3>
              <p className="text-xs text-ink-soft">
                {targetSession ? targetSession.vehiclePlate : destinationId} is right in front of you.
              </p>
            </div>
          </div>
          {targetSession && targetSession.status === 'active' && (
            <button
              type="button"
              onClick={() => endParkingSession(targetSession.id)}
              className="btn btn-primary text-xs whitespace-nowrap shadow-sm"
            >
              {t.common.endSession}
            </button>
          )}
        </div>
      )}

      {/* Expanded Turn-by-Turn Step List */}
      {stepsExpanded && route && (
        <div className="card bg-cream-50 p-5 border border-line space-y-3">
          <h4 className="text-sm font-semibold text-wine-900">
            Turn-by-turn Step Directions
          </h4>
          <div className="divide-y divide-line/60">
            {route.instructions.map((inst, i) => {
              const copy = getInstructionText(inst, language);
              const isCurrent = i === activeInstructionIndex;
              return (
                <div
                  key={inst.id}
                  className={`py-2.5 flex items-start gap-3 text-xs ${
                    isCurrent ? 'font-bold text-wine-900' : 'text-ink-soft'
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-cream-200 text-wine-700 font-mono flex items-center justify-center shrink-0 font-bold">
                    {i + 1}
                  </span>
                  <div>
                    <p>{copy.title}</p>
                    <p className="text-[11px] text-ink-muted">{copy.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
