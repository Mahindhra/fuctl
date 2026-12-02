import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Cpu,
  Eye,
  Flower2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface DashboardShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  title,
  subtitle,
  children,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);

  const items = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/recognize', label: 'AI Recognition', icon: Sparkles },
    { to: '/models', label: 'Model Benchmarks', icon: Cpu },
    { to: '/explainable-ai', label: 'Grad-CAM Studio', icon: Eye },
    { to: '/flowers', label: 'Botanical Atlas', icon: Flower2 },
  ];

  if (user?.role === 'admin') {
    items.push({ to: '/admin', label: 'Admin Console', icon: ShieldCheck });
  }

  return (
    <div className="min-h-screen bg-obsidian pt-16">
      <div className="mx-auto flex max-w-[1440px]">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-emerald-500/15 bg-charcoal/70 p-5 lg:block">
          <p className="px-3 font-mono text-[11px] uppercase tracking-widest text-gold-soft">
            Navigation
          </p>
          <nav className="mt-4 space-y-1.5">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'border border-emerald-400/25 bg-emerald-500/15 text-emerald-300'
                      : 'text-ivory/70 hover:bg-white/5 hover:text-ivory'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {user && (
            <div className="mt-8 rounded-2xl border border-emerald-500/15 bg-obsidian/70 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ivory/50">
                Active Session
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-ivory">
                {user.full_name}
              </p>
              <p className="truncate text-xs text-ivory/55">{user.email}</p>
              <span className="mt-2 inline-block rounded-full border border-gold-soft/30 bg-gold-soft/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-gold-bright">
                {user?.role}
              </span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2 text-xs text-ivory/70 hover:border-red-400/40 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-500/15 pb-6">
            <div>
              <h1 className="font-display text-3xl font-semibold text-ivory sm:text-4xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-ivory/65">{subtitle}</p>
            </div>

            <div className="relative flex items-center gap-3">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="System Notifications"
                className="relative rounded-xl border border-emerald-500/20 bg-charcoal p-2.5 text-ivory/80 hover:border-gold-soft/40"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-400" />
              </button>

              {notifOpen && (
                <div className="glass-panel-gold absolute right-0 top-12 z-30 w-72 rounded-2xl p-4 text-xs">
                  <p className="font-mono uppercase tracking-wider text-gold-soft">
                    System Status
                  </p>
                  <p className="mt-2 text-ivory/80">
                    All statistics on this dashboard are queried live from the MySQL{' '}
                    <code className="font-mono text-emerald-300">flower_ai_recognition</code>{' '}
                    database.
                  </p>
                  <Link
                    to="/recognize"
                    onClick={() => setNotifOpen(false)}
                    className="mt-3 inline-block font-medium text-emerald-300 hover:underline"
                  >
                    Run new classification →
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="mt-7">{children}</div>
        </main>
      </div>
    </div>
  );
};
