import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Flower2,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/api';
import { BotanicalFlowerScene } from '../three/BotanicalFlowerScene';
import { MagneticButton } from '../animations/MotionPrimitives';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): string | null => {
    if (mode === 'register' && fullName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (mode === 'register' && password !== confirmPassword) {
      return 'Passwords do not match.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const authenticatedUser =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(fullName.trim(), email.trim(), password);
      navigate(authenticatedUser?.role === 'admin' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian pt-16">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl lg:grid-cols-12">
        {/* Left Split: Botanical Visual */}
        <div className="relative hidden overflow-hidden border-r border-emerald-500/15 bg-forest-950/60 p-12 lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
          <div className="botanical-grid pointer-events-none absolute inset-0 opacity-50" />
          <div className="pointer-events-none absolute inset-0">
            <BotanicalFlowerScene />
          </div>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-soft/30 bg-obsidian/70 px-4 py-1.5 backdrop-blur-md">
              <Flower2 className="h-4 w-4 text-gold-soft" />
              <span className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                FloraVision Access
              </span>
            </div>
            <h1 className="mt-6 font-display text-4xl font-semibold text-ivory">
              Botanical Intelligence, Personalized
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/75">
              Sign in to persist your species classifications, inspect Grad-CAM visual
              explanations, and track research analytics in MySQL.
            </p>
          </div>

          <div className="relative z-10 glass-panel rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-sm font-medium text-ivory">
                  Role-Based JWT Authentication
                </p>
                <p className="text-xs text-ivory/60">
                  Salted password hashing, signed bearer tokens, and strict user/admin isolation.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Split: Form */}
        <div className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-6">
          <div className="glass-panel-gold w-full max-w-md rounded-3xl p-8">
            <div className="flex rounded-xl border border-emerald-500/20 bg-obsidian/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition ${
                  mode === 'login'
                    ? 'bg-emerald-600/80 text-ivory shadow'
                    : 'text-ivory/65 hover:text-ivory'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition ${
                  mode === 'register'
                    ? 'bg-emerald-600/80 text-ivory shadow'
                    : 'text-ivory/65 hover:text-ivory'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="mt-7 font-display text-3xl font-semibold text-ivory">
              {mode === 'login' ? 'Welcome Back' : 'Join the Laboratory'}
            </h2>
            <p className="mt-1.5 text-sm text-ivory/60">
              {mode === 'login'
                ? 'Authenticate to access your botanical prediction workspace.'
                : 'Register a researcher account to start classifying flower specimens.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-400/35 bg-red-500/10 p-3.5 text-sm text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ivory/70"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/70" />
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. Aarav Sharma"
                      className="w-full rounded-xl border border-emerald-500/20 bg-obsidian/80 py-3 pl-10 pr-4 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold-soft"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ivory/70"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/70" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="researcher@floravision.ai"
                    className="w-full rounded-xl border border-emerald-500/20 bg-obsidian/80 py-3 pl-10 pr-4 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold-soft"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ivory/70"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/70" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-emerald-500/20 bg-obsidian/80 py-3 pl-10 pr-11 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold-soft"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ivory/50 hover:text-ivory"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ivory/70"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/70" />
                    <input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-emerald-500/20 bg-obsidian/80 py-3 pl-10 pr-4 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold-soft"
                    />
                  </div>
                </div>
              )}

              <MagneticButton
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-700 py-3.5 text-sm font-semibold text-obsidian shadow-emerald transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Authenticating...'
                  : mode === 'login'
                  ? 'Sign In to Workspace'
                  : 'Create Researcher Account'}
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
