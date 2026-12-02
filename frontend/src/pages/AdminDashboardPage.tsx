import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Cpu, Database, ShieldCheck, Users } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { AnimatedCounter } from '../animations/MotionPrimitives';
import { adminService, extractApiError } from '../services/api';
import type { AdminAnalytics } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const loadAnalytics = () => {
    setLoading(true);
    adminService
      .getAnalytics()
      .then((res) => {
        setAnalytics(res);
        setError(null);
      })
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleToggleRole = async (userId: number, currentRole: 'user' | 'admin') => {
    const nextRole = currentRole === 'admin' ? 'user' : 'admin';
    setUpdatingUserId(userId);
    try {
      await adminService.updateUserRole(userId, nextRole);
      loadAnalytics();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <DashboardShell
      title="Administrator Command Center"
      subtitle="Platform-wide telemetry, user role governance, and MySQL prediction analytics."
    >
      {loading ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-ivory/70">
          Loading admin analytics...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-400/35 bg-red-500/10 p-6 text-sm text-red-200">
          {error}
        </div>
      ) : analytics ? (
        <div className="space-y-8">
          {/* KPIs */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Registered Users</span>
                <Users className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-ivory">
                <AnimatedCounter value={analytics.total_users} />
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Total Predictions</span>
                <Database className="h-4 w-4 text-gold-soft" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-emerald-300">
                <AnimatedCounter value={analytics.total_predictions} />
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Trained Models</span>
                <Cpu className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-ivory">
                <AnimatedCounter value={analytics.trained_models_count} />
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-ivory/55">
                <span>Mean Confidence</span>
                <Activity className="h-4 w-4 text-gold-soft" />
              </div>
              <p className="mt-3 font-mono text-3xl font-semibold text-gold-bright">
                <AnimatedCounter
                  value={analytics.average_confidence * 100}
                  decimals={1}
                  suffix="%"
                />
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                Prediction Distribution by Model
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.model_usage}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                    <XAxis dataKey="model_name" stroke="#a7f3d0" fontSize={12} />
                    <YAxis stroke="#a7f3d0" allowDecimals={false} fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071f15',
                        borderColor: 'rgba(231,200,115,0.3)',
                        borderRadius: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#34d399" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                Monthly Platform Predictions
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthly_predictions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.12)" />
                    <XAxis dataKey="month" stroke="#a7f3d0" fontSize={12} />
                    <YAxis stroke="#a7f3d0" allowDecimals={false} fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071f15',
                        borderColor: 'rgba(231,200,115,0.3)',
                        borderRadius: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#e7c873" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* User Management */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-soft" />
              <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
                User Management & Role-Based Access
              </h2>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-emerald-500/15 font-mono text-ivory/55">
                  <tr>
                    <th className="py-2.5 pr-4">ID</th>
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Joined</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.users.map((u) => (
                    <tr key={u.id} className="border-b border-emerald-500/10 text-ivory/85">
                      <td className="py-3 pr-4 font-mono text-ivory/50">#{u.id}</td>
                      <td className="py-3 pr-4 font-medium">{u.full_name}</td>
                      <td className="py-3 pr-4 font-mono">{u.email}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                            u.role === 'admin'
                              ? 'bg-gold-soft/20 text-gold-bright'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-mono text-ivory/55">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          disabled={updatingUserId === u.id}
                          onClick={() => handleToggleRole(u.id, u.role)}
                          className="rounded-lg border border-emerald-400/25 px-3 py-1 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/15 disabled:opacity-50"
                        >
                          {u.role === 'admin' ? 'Set User' : 'Promote Admin'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Global Activity Feed */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="font-mono text-xs uppercase tracking-widest text-gold-soft">
              Recent Classification Activity
            </h2>
            {analytics.recent_activity.length === 0 ? (
              <p className="mt-4 text-sm text-ivory/60">No prediction events recorded yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-emerald-500/15 font-mono text-ivory/55">
                    <tr>
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 pr-4">Predicted Species</th>
                      <th className="py-2.5 pr-4">Model</th>
                      <th className="py-2.5 pr-4">Confidence</th>
                      <th className="py-2.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.recent_activity.map((ev) => (
                      <tr key={ev.id} className="border-b border-emerald-500/10 text-ivory/85">
                        <td className="py-2.5 pr-4">{ev.user_name || 'Guest Researcher'}</td>
                        <td className="py-2.5 pr-4 font-medium">{ev.predicted_species}</td>
                        <td className="py-2.5 pr-4 font-mono text-emerald-300">
                          {ev.model_name}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-gold-bright">
                          {(ev.confidence * 100).toFixed(2)}%
                        </td>
                        <td className="py-2.5 font-mono text-ivory/55">
                          {new Date(ev.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
};
