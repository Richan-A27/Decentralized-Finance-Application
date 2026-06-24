import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  CircleDollarSign,
  Landmark,
  ReceiptText,
  Wallet,
} from 'lucide-react';
import { motion } from 'framer-motion';

import BlockchainVisualizer from '../components/BlockchainVisualizer';
import { fetchDashboard } from '../lib/api';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateLabel,
} from '../lib/format';

export default function Home() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard()
      .then((response) => setInsights(response))
      .catch((error) => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const cashFlowRows = [
    { label: 'Incoming', value: insights?.cash_flow?.incoming || 0, tone: 'text-brand-highlight' },
    { label: 'Outgoing', value: insights?.cash_flow?.outgoing || 0, tone: 'text-brand-alert' },
    { label: 'Invested', value: insights?.cash_flow?.invested || 0, tone: 'text-brand-accent' },
    { label: 'Left', value: insights?.cash_flow?.left || 0, tone: 'text-white' },
  ];

  const focusItems = insights?.spending_focus?.items || [];
  const pendingSync = (insights?.pending_sync_count || 0) > 0;

  return (
    <div className="space-y-8 max-w-[1480px] mx-auto">
      <div className="flex flex-col lg:flex-row justify-between lg:items-end gap-4">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.25em] text-gray-500">
            {greeting}, Richan
          </p>
          <h2 className="text-4xl font-black tracking-tight text-white mt-2">
            This month at a glance
          </h2>
          <p className="text-gray-400 mt-2 flex items-center gap-2 font-medium">
            <Bell className="w-4 h-4 text-brand-accent" />
            <span>
              {loading
                ? 'Refreshing your dashboard...'
                : `${insights?.total_transactions || 0} transactions in ${insights?.period || 'this month'}`}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.25em] text-gray-400 bg-white/5 px-4 py-3 rounded-full border border-white/5 shadow-inner">
          <div className={`w-2.5 h-2.5 rounded-full ${pendingSync ? 'bg-brand-alert' : 'bg-sky-400'} animate-pulse`} />
          <span>{pendingSync ? 'Bank updates waiting for chain sync' : 'Blockchain sync is up to date'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr_1.1fr] gap-4 items-start">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 min-h-[220px] flex flex-col"
        >
          <div className="flex items-start justify-between gap-4 mb-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-sm uppercase tracking-[0.22em] text-gray-400 font-bold">
                <Landmark className="w-4 h-4 text-brand-accent" />
                <span>Banks</span>
              </div>
              <div className="inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/5">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-brand-highlight" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-bold">Main account</p>
                  <p className="text-xl font-black text-white">{formatCurrency(insights?.cumulative_cash || 0)}</p>
                </div>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-sm uppercase tracking-[0.22em] text-gray-400 font-bold">Cumulative cash</p>
              <p className="text-5xl font-black text-white mt-3">{formatCurrency(insights?.cumulative_cash || 0)}</p>
              <p className="text-sm text-gray-500 mt-3">
                Net balance {formatCompactCurrency(insights?.net_balance || 0)} this month
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={insights?.chart_points || []}>
                <defs>
                  <linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4ade80" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#4ade80" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis
                  dataKey="label"
                  stroke="#6b7280"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis hide domain={['auto', 'auto']} />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.date ? formatDateLabel(payload[0].payload.date) : label}
                  contentStyle={{
                    backgroundColor: 'rgba(22, 22, 26, 0.96)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '16px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke="#4ade80"
                  strokeWidth={3}
                  fill="url(#cashFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        <div className="space-y-4">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="glass-card p-6 h-full flex flex-col justify-center"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-sm uppercase tracking-[0.22em] text-gray-400 font-bold">
                <CircleDollarSign className="w-4 h-4 text-brand-accent" />
                <span>Cash flow</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/5 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
                {insights?.period || 'This month'}
              </span>
            </div>

            <div className="space-y-5">
              {cashFlowRows.map((row) => (
                <div key={row.label} className="flex items-end justify-between gap-4">
                  <div>
                    <p className={`text-3xl font-black ${row.tone}`}>{formatCurrency(row.value)}</p>
                  </div>
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-bold">{row.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-5 border-t border-white/5 text-sm text-gray-400 leading-7">
              Monthly avg. {formatCompactCurrency(insights?.cash_flow?.monthly_average_income || 0)} incoming and{' '}
              {formatCompactCurrency(insights?.cash_flow?.monthly_average_expense || 0)} outgoing.
            </div>
          </motion.section>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="glass-card p-6 max-h-[460px] flex flex-col"
        >
          <div className="flex items-center justify-between mb-6 shrink-0">
            <p className="text-sm uppercase tracking-[0.22em] text-gray-400 font-bold">Recent transactions</p>
            <span className="text-xs uppercase tracking-[0.18em] text-brand-accent font-bold">Live</span>
          </div>

          <div className="space-y-4 overflow-y-auto custom-scrollbar pr-2 pb-2">
            {(insights?.recent_transactions || []).slice(0, 4).map((transaction) => (
              <div
                key={transaction.id}
                className="rounded-3xl border border-white/6 bg-white/[0.04] px-4 py-4 hover:bg-white/[0.06] transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-white leading-tight">
                      {transaction.merchant || transaction.description}
                    </p>
                    <p className="text-xs uppercase tracking-[0.18em] text-gray-500 mt-2">
                      {formatDateLabel(transaction.date)} · {transaction.source === 'bank_upload' ? 'Bank upload' : 'Manual'}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-gray-400">
                    {transaction.is_synced ? 'Synced' : 'Pending'}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-5 gap-4">
                  <p className={`text-3xl font-black ${transaction.type === 'income' ? 'text-brand-highlight' : 'text-white'}`}>
                    {transaction.type === 'income' ? '+' : '-'}
                    {formatCurrency(transaction.amount)}
                  </p>
                  <span className="px-3 py-2 rounded-2xl bg-white/[0.05] border border-white/6 text-xs font-black uppercase tracking-[0.18em] text-gray-300">
                    {transaction.category || 'Other'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6 overflow-hidden relative"
      >
        <div className="flex items-center justify-between mb-4 relative z-10">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-gray-400 font-bold">Neural Core - Blockchain Synchronization Status</p>
            <p className="text-sm text-gray-500 mt-2 max-w-2xl">
              {pendingSync ? 'Waiting for verified network transactions to be encrypted via Merkle matrix into the global immutable ledger.' : 'All financial data points are securely indexed and verified natively to the underlying chain.'}
            </p>
          </div>
          <span className={`px-4 py-2 rounded-full border text-[11px] font-black uppercase tracking-[0.22em] ${pendingSync ? 'bg-brand-alert/10 border-brand-alert/20 text-brand-alert' : 'bg-sky-400/10 border-sky-400/20 text-sky-400'}`}>
            {pendingSync ? `${insights?.pending_sync_count} pending syncs` : 'Audit Ledger Synchronized'}
          </span>
        </div>
        <div className="h-64 relative z-10 mt-4 rounded-3xl overflow-hidden border border-white/5">
          <BlockchainVisualizer status={pendingSync ? 'pending' : 'synced'} />
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass-card overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.4fr]">
          <div className="p-8 border-b lg:border-b-0 lg:border-r border-white/5">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2 text-sm uppercase tracking-[0.22em] text-gray-400 font-bold">
                <ReceiptText className="w-4 h-4 text-brand-accent" />
                <span>Spending summary</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/5 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
                {insights?.period || 'This month'}
              </span>
            </div>

            <div className="space-y-4">
              {(insights?.spending_summary || []).map((item, index) => (
                <div
                  key={item.name}
                  className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-3 border ${
                    index === 0 ? 'bg-white/[0.06] border-brand-accent/20' : 'bg-white/[0.03] border-white/5'
                  }`}
                >
                  <span className="text-sm font-black uppercase tracking-[0.18em] text-gray-300">
                    {item.name}
                  </span>
                  <span className="text-xl font-black text-white">{formatCurrency(item.amount)}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-white/6 bg-white/[0.03] px-4 py-4 text-sm text-gray-400">
              {pendingSync
                ? `${insights?.pending_sync_count} transactions still need blockchain upload.`
                : 'All imported transactions are already on the blockchain.'}
            </div>
          </div>

          <div className="p-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <p className="text-4xl font-black text-white">
                  {insights?.spending_focus?.name || 'Top category'}
                </p>
                <p className="text-2xl font-black text-gray-300 mt-3">
                  {formatCurrency(
                    (insights?.spending_summary || []).find(
                      (item) => item.name === insights?.spending_focus?.name,
                    )?.amount || 0,
                  )}
                </p>
              </div>
              <div className="text-sm text-gray-400 max-w-md leading-7">
                Your biggest expense area this month, broken down into the merchants where most of the money went.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-12">
              {focusItems.map((item, index) => (
                <div key={item.name} className="rounded-[2rem] border border-white/6 bg-white/[0.03] px-5 py-7 text-center">
                  <div className="mx-auto w-24 h-24 rounded-full border-[8px] border-white/6 flex items-center justify-center relative">
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(${index === 0 ? '#6366f1' : index === 1 ? '#10b981' : '#60a5fa'} 0deg, rgba(255,255,255,0.04) 240deg)`,
                        mask: 'radial-gradient(circle at center, transparent 58%, black 59%)',
                        WebkitMask: 'radial-gradient(circle at center, transparent 58%, black 59%)',
                      }}
                    />
                    <span className="relative z-10 text-sm font-black uppercase tracking-[0.18em] text-gray-300">{index + 1}</span>
                  </div>
                  <p className="text-xl font-black text-white mt-6">{item.name}</p>
                  <p className="text-2xl font-black text-gray-300 mt-2">{formatCurrency(item.amount)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
