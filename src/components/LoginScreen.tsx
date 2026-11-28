import React, { useState } from 'react';
import { Eye, EyeOff, Car, MapPin, ArrowRight, ShieldCheck, Sparkles, RefreshCw } from 'lucide-react';
import { useParking } from '../context/ParkingContext';
import { getTranslations } from '../data/translations';

/** Simple local captcha: two single-digit numbers, no external service needed. */
function makeCaptcha() {
  return {
    a: Math.floor(Math.random() * 9) + 1,
    b: Math.floor(Math.random() * 9) + 1,
  };
}

export function LoginScreen() {
  const { login, continueAsGuest, language, setLanguage } = useParking();
  const t = getTranslations(language);

  const [email, setEmail] = useState('driver@wheresmycar.app');
  const [password, setPassword] = useState('demo2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [captcha, setCaptcha] = useState(makeCaptcha);
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  const refreshCaptcha = () => {
    setCaptcha(makeCaptcha());
    setCaptchaAnswer('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (Number(captchaAnswer.trim()) !== captcha.a + captcha.b) {
      setError('Captcha answer is incorrect. Please try again.');
      refreshCaptcha();
      return;
    }
    setError('');
    login(email, undefined, 'driver');
  };

  return (
    <div className="min-h-screen w-full bg-[var(--canvas)] text-[var(--ink)] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Left Wine Gradient Panel */}
      <section className="relative lg:w-[48%] min-h-[340px] lg:min-h-screen bg-wine-panel text-cream-100 flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden border-b lg:border-b-0 lg:border-r border-gold-400/30">
        {/* Top Brand & Language Switch */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-3xl font-semibold text-gold-300">
              ParkTrace
            </p>
            <p className="text-xs text-cream-300/80 mt-0.5">
              Never forget where you parked.
            </p>
          </div>

          <div
            className="flex items-center gap-1 bg-wine-800/80 p-1 rounded-pill border border-gold-400/40"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 text-xs font-semibold rounded-pill transition-colors ${
                language === 'en'
                  ? 'bg-gold-400 text-wine-900 font-bold'
                  : 'text-cream-200 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`px-3 py-1 text-xs font-semibold rounded-pill transition-colors ${
                language === 'hi'
                  ? 'bg-gold-400 text-wine-900 font-bold'
                  : 'text-cream-200 hover:text-white'
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        {/* Center Copy */}
        <div className="relative z-10 my-10 lg:my-0 max-w-md">
          <span className="badge-offline mb-4 inline-flex items-center gap-1.5">
            <Sparkles size={14} className="text-wine-700" />
            {t.badgeAssistant}
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-semibold text-cream-100 leading-tight mb-4">
            {t.heroTitle}
          </h1>
          <hr className="hairline my-5 max-w-xs" />
          <p className="text-cream-200 text-base leading-relaxed mb-6">
            {t.heroSub}
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs text-gold-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gold-400" />
              <span>Offline QR Pillar Memory</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gold-400" />
              <span>Parky Voice Assistant</span>
            </div>
          </div>
        </div>

        {/* Bottom Tagline */}
        <div className="relative z-10 text-xs text-cream-300/80">
          DB City Mall · Smart Commercial Parking Platform
        </div>
      </section>

      {/* Right Login / Guest Entry Section */}
      <section className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-cream-50">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-semibold text-wine-900">
              Welcome to ParkTrace
            </h2>
            <p className="text-sm text-ink-soft mt-1">
              Sign in with your email or jump in instantly with demo explorer mode.
            </p>
          </div>

          {/* Quick Continue as Guest Button */}
          <button
            type="button"
            onClick={continueAsGuest}
            className="btn btn-gold w-full text-base font-bold shadow-lift py-3.5"
          >
            <span>Continue as Guest / Demo Mode</span>
            <ArrowRight size={18} />
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-line" />
            <span className="text-xs uppercase text-ink-muted font-semibold tracking-wider">
              Or sign in
            </span>
            <div className="flex-1 h-px bg-line" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-ink mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                required
                className="field text-sm"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-ink mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="field text-sm pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="login-captcha" className="block text-xs font-semibold text-ink mb-1.5">
                Captcha: prove you are not a robot
              </label>
              <div className="flex items-center gap-3">
                <div
                  className="select-none rounded-lg border border-line bg-cream-100 px-4 py-2.5 font-display text-lg font-semibold tracking-widest text-wine-900 whitespace-nowrap"
                  aria-label={`What is ${captcha.a} plus ${captcha.b}?`}
                >
                  {captcha.a} + {captcha.b} = ?
                </div>
                <input
                  id="login-captcha"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  placeholder="Answer"
                  required
                  className="field text-sm flex-1 min-w-0"
                />
                <button
                  type="button"
                  onClick={refreshCaptcha}
                  aria-label="Get a new captcha"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-wine-900 hover:bg-cream-100 cursor-pointer"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-bad bg-bad-soft p-2.5 rounded-lg border border-bad/30">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary w-full text-sm font-semibold shadow-sm py-3"
            >
              Sign In
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
