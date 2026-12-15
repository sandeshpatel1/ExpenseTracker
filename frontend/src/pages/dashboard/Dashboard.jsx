import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { IndianRupee, Receipt, TrendingDown, TrendingUp, CheckCircle2, Circle } from 'lucide-react';
import toast from 'react-hot-toast';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { getEntryStatsApi } from '../../api/entries';
import { inr } from '../../utils/format';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 22 } } };

export default function Dashboard() {
  const { effectiveCompany } = useAuth();
  const [s, setS] = useState(null);

  useEffect(() => {
    const load = () => getEntryStatsApi().then((r) => setS(r.data)).catch((e) => toast.error(e.response?.data?.message || 'Could not load dashboard'));
    load();
    const t = setInterval(load, 30000); // quietly refresh so the owner sees the day build up live
    return () => clearInterval(t);
  }, [effectiveCompany?.id]);

  if (!s) return <DashboardLayout title="Dashboard"><div className="h-28 rounded-xl2 bg-white dark:bg-zinc-900 animate-pulse" /></DashboardLayout>;

  const top = Math.max(1, ...s.today.users.map((u) => u.total));
  const chart = s.series.map((d) => ({ date: d._id.slice(5), total: d.total, expense: d.expense }));

  return (
    <DashboardLayout title="Dashboard">
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div variants={item}><StatCard label="Collected today" value={inr(s.today.total)} sub={`${s.today.count} charges`} icon={IndianRupee} accent /></motion.div>
          <motion.div variants={item}><StatCard label="Expenses today" value={inr(s.today.expense.total)} sub={`${s.today.expense.count} expenses`} icon={TrendingDown} /></motion.div>
          <motion.div variants={item}><StatCard label="Net profit today" value={inr(s.today.total - s.today.expense.total)} sub="collected minus expenses" icon={TrendingUp} accent /></motion.div>
          <motion.div variants={item}><StatCard label="Net this month" value={inr(s.month.total - s.month.expense.total)} sub={`${inr(s.month.total)} in · ${inr(s.month.expense.total)} out`} icon={Receipt} /></motion.div>
        </div>

        <Checklist s={s} />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <motion.div variants={item} className="lg:col-span-3">
            <Card className="p-5">
              <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 mb-4">Collected vs expenses, last 14 days</p>
              <div className="h-64">
                <ResponsiveContainer>
                  <AreaChart data={chart}>
                    <defs>
                      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="var(--brand-color)" stopOpacity={0.35} />
                        <stop offset="1" stopColor="var(--brand-color)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} width={48} />
                    <Tooltip formatter={(v) => inr(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.12)' }} />
                    <Area type="monotone" dataKey="total" name="Collected" stroke="var(--brand-color)" strokeWidth={3} fill="url(#g)" />
                    <Area type="monotone" dataKey="expense" name="Expenses" stroke="#FF453A" strokeWidth={2} fill="none" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={item} className="lg:col-span-2">
            <Card className="p-5 h-full">
              <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 mb-4">Today by team member</p>
              {s.today.users.length === 0 ? (
                <EmptyState icon={Receipt} title="No charges yet today" description="Entries will show up here as your team records them." />
              ) : (
                <div className="space-y-4">
                  {s.today.users.map((u) => (
                    <div key={u._id}>
                      <div className="flex justify-between text-[13px]">
                        <span className="text-ink dark:text-zinc-200 font-medium">{u.name} <span className="text-ink-tertiary dark:text-zinc-500">· {u.count}</span></span>
                        <span className="font-semibold tabular-nums text-ink dark:text-zinc-100">{inr(u.total)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] mt-1.5 overflow-hidden">
                        <motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${(u.total / top) * 100}%` }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex gap-4 text-[12px] text-ink-secondary dark:text-zinc-400">
                    {s.today.modes.map((m) => <span key={m._id} className="capitalize">{m._id}: <b>{inr(m.total)}</b></span>)}
                  </div>
                </div>
              )}
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}

// Shows new admins what to do first; disappears once everything is done.
function Checklist({ s }) {
  const steps = [
    { done: s.staffCount > 0, label: 'Add your staff logins', to: '/users' },
    { done: s.all.count > 0, label: 'Record your first charge', to: '/charges' },
    { done: s.all.expense.count > 0, label: "Add today's expenses", to: '/expenses' },
  ];
  if (steps.every((x) => x.done)) return null;
  return (
    <motion.div variants={item}>
      <Card className="p-5">
        <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 mb-3">Getting started · {steps.filter((x) => x.done).length}/{steps.length}</p>
        <div className="flex flex-wrap gap-3">
          {steps.map((x) => (
            <Link key={x.to} to={x.to} className={`press-feedback flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-medium ${x.done ? 'bg-green-500/10 text-green-600' : 'bg-brand/10 text-brand'}`}>
              {x.done ? <CheckCircle2 size={16} /> : <Circle size={16} />} {x.label}
            </Link>
          ))}
        </div>
      </Card>
    </motion.div>
  );
}
