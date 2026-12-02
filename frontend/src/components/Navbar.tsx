import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Flower2,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navLinks = [
  { to: '/recognize', label: 'Recognize' },
  { to: '/models', label: 'Models' },
  { to: '/explainable-ai', label: 'Grad-CAM' },
  { to: '/flowers', label: 'Botanical Atlas' },
];

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-emerald-500/15 bg-obsidian/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-soft/40 bg-forest-900/80 text-gold-soft shadow-gold transition group-hover:scale-105">
            <Flower2 className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-xl font-semibold tracking-wide text-ivory">
              Flora<span className="text-gold-soft">Vision</span>
            </span>
            <span className="ml-2 hidden rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-emerald-300 sm:inline-block">
              AI Lab
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-ivory/75 hover:bg-white/5 hover:text-ivory'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          {user && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-ivory/75 hover:bg-white/5 hover:text-ivory'
                }`
              }
            >
              Dashboard
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-gold-soft/15 text-gold-bright'
                    : 'text-gold-soft/85 hover:bg-gold-soft/10 hover:text-gold-bright'
                }`
              }
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-forest-900/70 px-3 py-1.5 text-xs text-ivory/90 transition hover:border-emerald-400/40"
              >
                <UserIcon className="h-3.5 w-3.5 text-emerald-400" />
                <span className="max-w-[120px] truncate">{user.full_name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-ivory/75 transition hover:border-red-400/40 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-ivory/80 transition hover:text-ivory"
              >
                Sign In
              </Link>
              <Link
                to="/recognize"
                className="flex items-center gap-2 rounded-full border border-gold-soft/50 bg-gradient-to-r from-emerald-600 to-forest-700 px-4 py-2 text-sm font-medium text-ivory shadow-emerald transition hover:brightness-110"
              >
                <Sparkles className="h-4 w-4 text-gold-bright" />
                Try AI
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Navigation Menu"
          className="rounded-lg border border-emerald-500/20 p-2 text-ivory/80 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-emerald-500/15 bg-obsidian/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-emerald-500/15 text-emerald-300' : 'text-ivory/80'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-ivory/80"
                >
                  Dashboard
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-gold-soft"
                  >
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-red-400/30 py-2 text-sm text-red-300"
                >
                  <LogOut className="h-4 w-4" />
                  Logout ({user.full_name})
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="mt-2 rounded-lg bg-emerald-600/80 py-2.5 text-center text-sm font-semibold text-ivory"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
