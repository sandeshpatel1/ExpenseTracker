import { useEffect, useState, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { IndianRupee, Receipt, TrendingDown, TrendingUp, CheckCircle2, Circle } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { getEntryStatsApi } from '../../api/entries';
import { inr, todayStr } from '../../utils/format';

const DashboardChart = lazy(() => import('./DashboardChart'));

const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 26 } } };

const cacheKey = (id) => `ct_dash_${id}`;
const readCache = (id) => {
  try {
    return JSON.parse(sessionStorage.getItem(cacheKey(id)) || 'null');
  } catch {
    return null;
  }
};
const writeCache = (id, data) => {
  try {
    sessionStorage.setItem(cacheKey(id), JSON.stringify(data));
  } catch {
    /* storage full or blocked: ignore */
  }
};

const Skeleton = ({ className = '' }) => (
  <div className={`rounded-xl2 bg-white dark:bg-zinc-900 border border-black/[0.06] dark:border-white/[0.08] animate-pulse ${className}`} />
);

export default function Dashboard() {
  const { effectiveCompany } = useAuth();
  const navigate = useNavigate();
  const cid = effectiveCompany?.id || effectiveCompany?._id || 'self';
  const [s, setS] = useState(() => readCache(cid));

  useEffect(() => {
    let alive = true;
    setS(readCache(cid)); // show the last known numbers instantly
    const load = () => {
      if (document.hidden) return;
      getEntryStatsApi()
        .then((r) => {
          if (!alive) return;
          setS(r.data);
          writeCache(cid, r.data);
        })
        .catch((e) => toast.error(e.response?.data?.message || 'Could not load dashboard', { id: 'dash-err' }));
    };
    load();
    const t = setInterval(load, 30000);
    const onVisible = () => !document.hidden && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [cid]);

  if (!s) {
    return (
      <DashboardLayout title="Dashboard">
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <Skeleton className="h-72 lg:col-span-3" />
            <Skeleton className="h-72 lg:col-span-2" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const top = Math.max(1, ...s.today.users.map((u) => u.total));
  const chart = s.series.map((d) => ({ date: d._id.slice(5), total: d.total, expense: d.expense }));

  // Each stat opens the page it comes from, pre-filtered to the same period.
  const today = todayStr();
  const monthStart = `${today.slice(0, 8)}01`;
  const goEntries = (from, to, extra = '') => navigate(`/entries?from=${from}&to=${to}${extra}`);
  const goExpenses = (from, to) => navigate(`/expenses?from=${from}&to=${to}`);

  return (
    <DashboardLayout title="Dashboard">
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div variants={item}><StatCard label="Collected today" value={inr(s.today.total)} sub={`${s.today.count} charges`} icon={IndianRupee} accent onClick={() => goEntries(today, today)} /></motion.div>
          <motion.div variants={item}><StatCard label="Expenses today" value={inr(s.today.expense.total)} sub={`${s.today.expense.count} expenses`} icon={TrendingDown} onClick={() => goExpenses(today, today)} /></motion.div>
          <motion.div variants={item}><StatCard label="Net profit today" value={inr(s.today.total - s.today.expense.total)} sub="collected minus expenses" icon={TrendingUp} accent onClick={() => goEntries(today, today)} /></motion.div>
          <motion.div variants={item}><StatCard label="Net this month" value={inr(s.month.total - s.month.expense.total)} sub={`${inr(s.month.total)} in · ${inr(s.month.expense.total)} out`} icon={Receipt} onClick={() => goEntries(monthStart, today)} /></motion.div>
        </div>

        <Checklist s={s} />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <motion.div variants={item} className="lg:col-span-3 min-w-0">
            <Card className="p-4 sm:p-5">
              <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 mb-4">Collected vs expenses, last 14 days</p>
              <div className="h-56 sm:h-64">
                <Suspense fallback={<div className="h-full rounded-xl bg-black/[0.03] dark:bg-white/[0.04] animate-pulse" />}>
                  <DashboardChart data={chart} />
                </Suspense>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={item} className="lg:col-span-2 min-w-0">
            <Card className="p-4 sm:p-5 h-full">
              <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 mb-4">Today by team member</p>
              {s.today.users.length === 0 ? (
                <EmptyState icon={Receipt} title="No charges yet today" description="Entries will show up here as your team records them." />
              ) : (
                <div className="space-y-4">
                  {s.today.users.map((u) => (
                    <button
                      type="button"
                      key={u._id}
                      onClick={() => goEntries(today, today, `&user=${u._id}`)}
                      className="press-feedback block w-full text-left"
                      title={`View ${u.name}'s entries today`}
                    >
                      <div className="flex justify-between text-[13px]">
                        <span className="text-ink dark:text-zinc-200 font-medium">{u.name} <span className="text-ink-tertiary dark:text-zinc-500">· {u.count}</span></span>
                        <span className="font-semibold tabular-nums text-ink dark:text-zinc-100">{inr(u.total)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-black/[0.05] dark:bg-white/[0.08] mt-1.5 overflow-hidden">
                        <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${(u.total / top) * 100}%` }} />
                      </div>
                    </button>
                  ))}
                  <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-secondary dark:text-zinc-400">
                    {s.today.modes.map((m) => (
                      <button type="button" key={m._id} onClick={() => navigate(`/entries?from=${today}&to=${today}&mode=${m._id}`)} className="capitalize hover:underline">
                        {m._id}: <b>{inr(m.total)}</b>
                      </button>
                    ))}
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
      <Card className="p-4 sm:p-5">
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