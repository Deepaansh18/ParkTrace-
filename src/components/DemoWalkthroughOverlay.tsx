import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  X,
  Volume2,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { speakInstruction, stopSpeaking } from '../utils/speech';

interface DemoStage {
  step: number;
  route: string;
  title: string;
  caption: string;
  voiceText: string;
  highlight: string;
}

const DEMO_STAGES: DemoStage[] = [
  {
    step: 1,
    route: '/park',
    title: '1. Vehicle Registration',
    caption:
      'Drivers enter their registration plate (e.g. MP04XY1234) and category in seconds with zero clutter.',
    voiceText:
      'Step one: Vehicle registration. Enter your license plate and category in seconds.',
    highlight: 'Park · Step 1',
  },
  {
    step: 2,
    route: '/park',
    title: '2. Pillar QR Identification',
    caption:
      'Scanning a pillar QR plaque (like B2-ZB-15) automatically captures facility, floor, zone, and slot.',
    voiceText:
      'Step two: Pillar QR identification automatically captures Basement 2, Zone B, Slot 15.',
    highlight: 'QR Token · B2-ZB-15',
  },
  {
    step: 3,
    route: '/find',
    title: '3. Instant Vehicle Retrieval',
    caption:
      'Searching the registration plate brings up exact bay, pillar photo, live timer, and fee estimate.',
    voiceText:
      'Step three: Instant vehicle retrieval shows exact floor, zone, live duration, and estimated fee.',
    highlight: 'Find · Live Timer',
  },
  {
    step: 4,
    route: '/navigate',
    title: '4. Dijkstra Indoor Underground Wayfinding',
    caption:
      'Turn-by-turn underground route computation using Dijkstra shortest-path with step-free elevator options.',
    voiceText:
      'Step four: Indoor navigation computes the shortest step-free path directly to the parked bay.',
    highlight: 'Dijkstra Shortest Path',
  },
  {
    step: 5,
    route: '/parky',
    title: '5. Parky — Offline Voice Valet',
    caption:
      'Ask aloud in English or Hindi "ParkTrace" or "Find an EV slot", and Parky speaks back instantly.',
    voiceText:
      'Step five: Parky is your conversational voice assistant. Ask where your car is anytime.',
    highlight: 'Parky Voice Assistant',
  },
  {
    step: 6,
    route: '/admin',
    title: '6. Operator Console & Analytics',
    caption:
      'Facility operators monitor live floor occupancy donuts, peak-hour flow, and export CSV session logs.',
    voiceText:
      'Final step: Facility operators view live occupancy analytics and congestion alerts.',
    highlight: 'Operator Console',
  },
];

export function DemoWalkthroughOverlay() {
  const { isDemoRunning, stopDemoWalkthrough, settings, language } = useParking();
  const [stageIdx, setStageIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const navigate = useNavigate();

  const stage = DEMO_STAGES[stageIdx];

  useEffect(() => {
    if (!isDemoRunning) {
      stopSpeaking();
      setStageIdx(0);
      setAutoPlay(true);
      return;
    }
    navigate(stage.route);
    speakInstruction(stage.voiceText, language, settings.voiceGuidance);
  }, [isDemoRunning, stageIdx, stage.route, stage.voiceText, navigate, settings.voiceGuidance, language]);

  useEffect(() => {
    if (!isDemoRunning || !autoPlay) return;
    const timer = window.setTimeout(() => {
      if (stageIdx < DEMO_STAGES.length - 1) {
        setStageIdx((i) => i + 1);
      } else {
        setAutoPlay(false);
      }
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [isDemoRunning, autoPlay, stageIdx]);

  if (!isDemoRunning) return null;

  return (
    <div
      role="region"
      aria-label="Guided product demonstration"
      className="fixed bottom-16 md:bottom-6 left-4 right-4 md:left-72 md:right-8 z-40 pointer-events-none flex justify-center"
    >
      <div className="pointer-events-auto w-full max-w-3xl card bg-cream-50/95 backdrop-blur-md border border-gold-400 shadow-lift p-4 sm:p-5">
        {/* Progress Bar */}
        <div className="flex items-center gap-1.5 mb-3">
          {DEMO_STAGES.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setStageIdx(idx)}
              aria-label={`Jump to demo step ${s.step}`}
              className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                idx <= stageIdx ? 'bg-wine-600' : 'bg-cream-300'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-wine-700 font-semibold">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-gold-700" />
              <span>Guided Tour · {stage.highlight}</span>
              <span className="text-ink-muted font-mono">
                ({stage.step}/{DEMO_STAGES.length})
              </span>
            </div>
            <h4 className="text-base font-display font-semibold text-wine-900">{stage.title}</h4>
            <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">
              {stage.caption}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              disabled={stageIdx === 0}
              onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
              aria-label="Previous step"
              className="w-9 h-9 rounded-full bg-cream-100 border border-line text-ink hover:bg-gold-100 disabled:opacity-30 flex items-center justify-center cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setAutoPlay((p) => !p)}
              aria-label={autoPlay ? 'Pause demo' : 'Resume demo'}
              className="w-9 h-9 rounded-full bg-wine-600 text-cream-100 hover:bg-wine-700 flex items-center justify-center cursor-pointer shadow-sm"
            >
              {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            {stageIdx < DEMO_STAGES.length - 1 ? (
              <button
                type="button"
                onClick={() => setStageIdx((i) => Math.min(DEMO_STAGES.length - 1, i + 1))}
                aria-label="Next step"
                className="w-9 h-9 rounded-full bg-cream-100 border border-line text-ink hover:bg-gold-100 flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={stopDemoWalkthrough}
                className="h-9 px-3.5 rounded-pill bg-gold-400 hover:bg-gold-300 text-wine-900 font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-sm"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Finish</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                speakInstruction(stage.voiceText, language, true)
              }
              aria-label="Replay voice"
              className="w-9 h-9 rounded-full bg-cream-100 border border-line text-wine-700 hover:bg-gold-100 flex items-center justify-center cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={stopDemoWalkthrough}
              aria-label="Close walkthrough"
              className="w-9 h-9 rounded-full bg-cream-100 border border-line text-bad hover:bg-bad-soft flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
