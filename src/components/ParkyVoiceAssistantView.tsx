import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Navigation,
  Car,
  Clock,
  Zap,
  Sparkles,
  Info,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';
import { speakInstruction, stopSpeaking } from '../utils/speech';
import { useNavigate } from 'react-router-dom';
import { calculateParkingFee, formatDuration } from '../utils/parkingLogic';

interface ChatMessage {
  id: string;
  sender: 'user' | 'parky';
  text: string;
  timestamp: string;
  action?: {
    type: 'navigate' | 'park' | 'find';
    slotId?: string;
    sessionId?: string;
    label: string;
  };
}

export function ParkyVoiceAssistantView() {
  const {
    sessions,
    slots,
    language,
    settings,
    openNavigationForSession,
    openNavigationForSlot,
  } = useParking();
  const t = getTranslations(language);
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const [isListening, setIsListening] = useState(false);
  const [voiceSpeechEnabled, setVoiceSpeechEnabled] = useState(true);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'init-msg',
      sender: 'parky',
      text: isHi ? t.parkyGreeting : t.parkyGreeting,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const activeSessions = sessions.filter((s) => s.status === 'active');
  const myCarSession = activeSessions[0] || null;

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isListening]);

  // Handle Speech Recognition setup
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = isHi ? 'hi-IN' : 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          handleUserQuery(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      stopSpeaking();
    };
  }, [language, isHi]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(t.errMic);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      stopSpeaking();
      try {
        recognitionRef.current.lang = isHi ? 'hi-IN' : 'en-US';
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn('Error starting speech recognition:', err);
      }
    }
  };

  const speak = (text: string) => {
    if (voiceSpeechEnabled) {
      speakInstruction(text, language, true);
    }
  };

  const handleUserQuery = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');

    // Answer resolution logic
    const lower = trimmed.toLowerCase();
    let replyText = '';
    let action: ChatMessage['action'] = undefined;

    // Intent 1: ParkTrace / Where did I park?
    if (
      lower.includes('where') ||
      lower.includes('car') ||
      lower.includes('park') ||
      lower.includes('कहाँ') ||
      lower.includes('गाड़ी') ||
      lower.includes('कार')
    ) {
      if (myCarSession) {
        const floorName = myCarSession.floor === 'B1' ? (isHi ? 'बेसमेंट 1' : 'Basement 1') : (isHi ? 'बेसमेंट 2' : 'Basement 2');
        const zoneName = myCarSession.zone === 'ZA' ? (isHi ? 'ज़ोन A' : 'Zone A') : (isHi ? 'ज़ोन B' : 'Zone B');
        const slotName = myCarSession.slotId;
        
        replyText = isHi
          ? `आपकी गाड़ी ${myCarSession.vehiclePlate} ${floorName}, ${zoneName}, स्लॉट ${slotName} में पार्क है। लिफ्ट से लगभग 90 मीटर दूर है।`
          : `Your vehicle (${myCarSession.vehiclePlate}) is parked in ${floorName}, ${zoneName}, at slot ${slotName}. It is about 90 metres from the central lift.`;
        
        action = {
          type: 'navigate',
          sessionId: myCarSession.id,
          slotId: myCarSession.slotId,
          label: isHi ? 'मेरी गाड़ी तक चलिए' : 'Walk me to my car',
        };
      } else {
        replyText = isHi
          ? 'अभी आपकी कोई गाड़ी पार्क दर्ज नहीं है। आप पार्क टैब पर जाकर अपना स्लॉट दर्ज कर सकते हैं।'
          : 'You do not have any active parked vehicle recorded yet. You can save your bay on the Park page.';
        action = {
          type: 'park',
          label: isHi ? 'गाड़ी पार्क करें' : "I've parked",
        };
      }
    }
    // Intent 2: Fee / Cost / Charges
    else if (
      lower.includes('fee') ||
      lower.includes('cost') ||
      lower.includes('rate') ||
      lower.includes('how much') ||
      lower.includes('charges') ||
      lower.includes('शुल्क') ||
      lower.includes('पैसे') ||
      lower.includes('रुपये')
    ) {
      if (myCarSession) {
        const fee = calculateParkingFee(myCarSession.startTime, settings.hourlyRate);
        const elapsedSeconds = Math.max(
          1,
          Math.floor((Date.now() - new Date(myCarSession.startTime).getTime()) / 1000)
        );
        const duration = formatDuration(elapsedSeconds);
        replyText = isHi
          ? `आपकी गाड़ी ${duration} से पार्क है। वर्तमान अनुमानित शुल्क ₹${fee} है।`
          : `Your vehicle has been parked for ${duration}. The estimated fee right now is ₹${fee}.`;
      } else {
        replyText = isHi
          ? `हमारी मानक पार्किंग दर ₹${settings.hourlyRate} प्रति घंटा है।`
          : `Our standard parking fee is ₹${settings.hourlyRate} per hour.`;
      }
    }
    // Intent 3: Free slots / EV slots / Availability
    else if (
      lower.includes('ev') ||
      lower.includes('charge') ||
      lower.includes('charging') ||
      lower.includes('ईवी') ||
      lower.includes('चार्ज')
    ) {
      const freeEv = slots.find((s) => s.type === 'ev' && !s.occupied);
      if (freeEv) {
        replyText = isHi
          ? `हाँ, स्लॉट ${freeEv.id} (${freeEv.floor === 'B1' ? 'बेसमेंट 1' : 'बेसमेंट 2'}) पर EV चार्जिंग पॉइंट खाली उपलब्ध है!`
          : `Yes, slot ${freeEv.id} on ${freeEv.floor === 'B1' ? 'Basement 1' : 'Basement 2'} has a fast EV charger available right now!`;
        action = {
          type: 'navigate',
          slotId: freeEv.id,
          label: isHi ? 'EV स्लॉट का रास्ता देखें' : 'Navigate to EV Slot',
        };
      } else {
        replyText = isHi
          ? 'माफ़ कीजिए, अभी सभी EV चार्जिंग स्लॉट व्यस्त हैं।'
          : 'All EV charging slots are currently occupied. Please check back shortly.';
      }
    }
    // Intent 4: Total slots / how many free
    else if (
      lower.includes('free') ||
      lower.includes('available') ||
      lower.includes('empty') ||
      lower.includes('खाली') ||
      lower.includes('उपलब्ध') ||
      lower.includes('जगह')
    ) {
      const freeCount = slots.filter((s) => !s.occupied).length;
      replyText = isHi
        ? `वर्तमान में पूरे परिसर में ${freeCount} पार्किंग स्लॉट खाली हैं। सबसे अधिक जगह बेसमेंट 2, ज़ोन B में है।`
        : `There are ${freeCount} slots free right now across the complex. The most open space is in Basement 2, Zone B.`;
    }
    // Intent 5: Navigate
    else if (
      lower.includes('navigate') ||
      lower.includes('walk') ||
      lower.includes('direction') ||
      lower.includes('way') ||
      lower.includes('रास्ता') ||
      lower.includes('नेविगेट')
    ) {
      if (myCarSession) {
        replyText = isHi
          ? 'चलिए, आपको आपकी गाड़ी तक ले चलते हैं।'
          : "Sure thing, let's guide you back to your vehicle.";
        action = {
          type: 'navigate',
          sessionId: myCarSession.id,
          slotId: myCarSession.slotId,
          label: isHi ? 'इनडोर नेविगेशन शुरू करें' : 'Start Navigation',
        };
      } else {
        replyText = isHi
          ? 'कृपया पहले अपना स्लॉट नंबर बताइए या मैप पर चुनिए।'
          : 'Please tell me your slot number or select it on the indoor map.';
        action = {
          type: 'navigate',
          slotId: 'B2-ZB-12',
          label: isHi ? 'इनडोर मैप खोलें' : 'Open Indoor Map',
        };
      }
    }
    // Fallback
    else {
      replyText = isHi ? t.parkyDidntCatch : t.parkyDidntCatch;
    }

    const botMsg: ChatMessage = {
      id: `b-${Date.now()}`,
      sender: 'parky',
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action,
    };

    setTimeout(() => {
      setMessages((prev) => [...prev, botMsg]);
      speak(replyText);
    }, 450);
  };

  const handleActionClick = (action: NonNullable<ChatMessage['action']>) => {
    if (action.type === 'navigate') {
      if (action.sessionId) {
        openNavigationForSession(action.sessionId);
      } else if (action.slotId) {
        openNavigationForSlot(action.slotId);
      }
      navigate('/navigate');
    } else if (action.type === 'park') {
      navigate('/park');
    } else if (action.type === 'find') {
      navigate('/find');
    }
  };

  const sampleChips = isHi
    ? [
        'मेरी गाड़ी कहाँ है?',
        'पार्किंग शुल्क कितना है?',
        'क्या EV चार्जर खाली है?',
        'कितने स्लॉट उपलब्ध हैं?',
      ]
    : [
        'ParkTrace',
        'How much is my parking fee?',
        'Find me a free EV slot',
        'How many slots are free?',
      ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="badge-assistant">
              <Sparkles size={14} className="text-wine-700" />
              {t.badgeAssistant}
            </span>
            <span className="badge-sim">{t.badgeSim}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-semibold mt-2 text-wine-900">
            Parky — Voice Valet
          </h1>
          <p className="text-ink-soft text-base mt-1">
            {isHi
              ? 'आवाज़ में पूछिए या टाइप कीजिए, पार्की तुरंत जवाब देगा।'
              : 'Ask out loud or type your question. Parky knows where your car is and how to get there.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !voiceSpeechEnabled;
            setVoiceSpeechEnabled(next);
            if (!next) stopSpeaking();
          }}
          className="btn btn-ghost self-start sm:self-auto text-sm px-4 py-2 min-h-[42px]"
          title={voiceSpeechEnabled ? 'Mute voice audio' : 'Enable voice audio'}
        >
          {voiceSpeechEnabled ? (
            <>
              <Volume2 size={16} />
              <span>Voice ON</span>
            </>
          ) : (
            <>
              <VolumeX size={16} />
              <span>Voice Muted</span>
            </>
          )}
        </button>
      </div>

      {/* Main Conversation Card */}
      <div className="card bg-cream-50 flex flex-col h-[520px] overflow-hidden p-0 shadow-soft border border-line">
        {/* Chat message history */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.map((m) => {
            const isParky = m.sender === 'parky';
            return (
              <div
                key={m.id}
                className={`flex gap-3 max-w-[85%] ${
                  isParky ? 'self-start mr-auto' : 'self-end ml-auto flex-row-reverse'
                }`}
              >
                {isParky && (
                  <div className="w-10 h-10 rounded-full bg-wine-900 text-gold-300 flex items-center justify-center font-display font-bold text-lg shrink-0 shadow-sm border border-gold-400/40">
                    P
                  </div>
                )}
                <div>
                  <div
                    className={`rounded-2xl p-4 text-base shadow-sm ${
                      isParky
                        ? 'bg-cream-100 text-ink border border-line rounded-tl-sm'
                        : 'bg-wine-600 text-cream-100 rounded-tr-sm'
                    }`}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    {m.action && (
                      <button
                        type="button"
                        onClick={() => handleActionClick(m.action!)}
                        className="btn btn-gold text-sm mt-3 py-2 px-4 shadow-sm"
                      >
                        <Navigation size={15} />
                        <span>{m.action.label}</span>
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                  <span
                    className={`text-xs text-ink-muted mt-1 block ${
                      isParky ? 'text-left' : 'text-right'
                    }`}
                  >
                    {m.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {isListening && (
            <div className="flex gap-3 items-center text-ink-soft animate-soft-pulse pl-2">
              <div className="w-8 h-8 rounded-full bg-wine-600 text-gold-300 flex items-center justify-center">
                <Mic size={16} />
              </div>
              <span className="italic font-medium">{t.parkyListening}</span>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        {/* Suggested Prompt Chips */}
        <div className="px-4 py-2 border-t border-line/60 bg-cream-100 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-semibold text-ink-muted whitespace-nowrap">
            {isHi ? 'सुझाव:' : 'Try asking:'}
          </span>
          {sampleChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleUserQuery(chip)}
              className="text-xs px-3 py-1.5 rounded-pill bg-cream-50 hover:bg-gold-100 text-wine-800 border border-gold-400/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-cream-50 border-t border-line flex items-center gap-3">
          <button
            type="button"
            onClick={toggleListening}
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 transition-all ${
              isListening
                ? 'bg-wine-600 text-gold-300 ring-4 ring-gold-400 animate-pulse'
                : 'bg-gold-400 text-wine-900 hover:bg-gold-300 shadow-sm'
            }`}
            aria-label={isListening ? 'Stop listening' : 'Start speaking'}
          >
            {isListening ? <MicOff size={22} /> : <Mic size={22} />}
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleUserQuery(inputText);
            }}
            className="flex-1 flex gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isHi ? 'यहाँ अपना सवाल लिखें या बोलें...' : 'Type your question or tap the mic...'}
              className="field flex-1"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="btn btn-primary px-5 py-2 disabled:opacity-40"
            >
              <Send size={18} />
              <span className="hidden sm:inline">{isHi ? 'भेजें' : 'Ask'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Helpful Info Aside */}
      <div className="card card-wine p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="text-gold-300 font-display text-xl font-semibold">
            {isHi ? 'ऑफ़लाइन स्मार्ट तकनीक' : 'Offline Voice & Local Memory'}
          </div>
          <p className="text-cream-200 text-sm mt-1 max-w-xl">
            {isHi
              ? 'पार्की आपके डिवाइस पर बिना किसी बाहरी इंटरनेट कनेक्शन के भी काम कर सकता है। बेसमेंट में नेटवर्क न होने पर भी आपकी गाड़ी सुरक्षित याद रहती है।'
              : 'Parky works offline and reads stored local bay data even deep underground where cellular signals drop. Instant guidance, anytime.'}
          </p>
        </div>
        {myCarSession && (
          <button
            type="button"
            onClick={() => {
              openNavigationForSession(myCarSession.id);
              navigate('/navigate');
            }}
            className="btn btn-gold text-sm whitespace-nowrap shrink-0"
          >
            <Navigation size={16} />
            <span>{isHi ? 'गाड़ी का नक्शा' : 'Take me to my car'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
