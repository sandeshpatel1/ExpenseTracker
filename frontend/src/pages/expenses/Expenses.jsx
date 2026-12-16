import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, Trash2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import ConfirmModal from '../../components/ui/ConfirmModal';
import { useAuth } from '../../context/AuthContext';
import { createExpenseApi, getExpensesApi, deleteExpenseApi } from '../../api/expenses';
import { inr, fmtDateTime, todayStr } from '../../utils/format';

const CATEGORIES = ['Rent', 'Electricity', 'Internet', 'Paper & Ink', 'Salary', 'Tea & Snacks', 'Repairs', 'Recharge', 'Other'];
const spring = { type: 'spring', stiffness: 260, damping: 22 };
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

export default function Expenses() {
  const { effectiveCompany } = useAuth();
  const [sp] = useSearchParams(); // dashboard "Expenses today" links here with ?from&to
  const [f, setF] = useState({ category: 'Other', amount: '', note: '', mode: 'cash' });
  const [range, setRange] = useState({ from: sp.get('from') || todayStr(), to: sp.get('to') || todayStr() });
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState(false);
  const [clientId, setClientId] = useState(newId());

  const [deleting, setDeleting] = useState(null);
  const [delBusy, setDelBusy] = useState(false);

  const load = () => getExpensesApi(range).then((r) => { setRows(r.data); setTotal(r.total); }).catch(() => toast.error('Could not load expenses'));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [range, effectiveCompany?.id]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createExpenseApi({ ...f, amount: Number(f.amount), clientId });
      toast.success('Expense added. Dashboard updated');
      setF({ ...f, amount: '', note: '' });
      setClientId(newId());
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save expense');
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async (reason) => {
    setDelBusy(true);
    try {
      await deleteExpenseApi(deleting._id, reason);
      toast.success('Expense removed (kept in Recycle Bin)');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete');
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <DashboardLayout title="Expenses">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="lg:col-span-2">
          <Card glass className="p-6">
            <form onSubmit={save} className="space-y-4">
              <div>
                <p className="text-[13px] font-medium text-ink-secondary dark:text-zinc-400 mb-2">Category</p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <motion.button type="button" key={c} whileTap={{ scale: 0.92 }} onClick={() => setF({ ...f, category: c })}
                      className={`px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors ${f.category === c ? 'bg-brand text-white' : 'bg-black/[0.05] dark:bg-white/[0.08] text-ink-secondary dark:text-zinc-300'}`}>
                      {c}
                    </motion.button>
                  ))}
                </div>
              </div>
              <Input label="Amount spent (₹)" type="number" min="1" step="any" inputMode="decimal" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
              <Input label="Note (optional)" placeholder="e.g. A4 paper ream" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
              <Select label="Paid by" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>
                <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option>
              </Select>
              <Button type="submit" className="w-full" size="lg" loading={saving}>Add expense</Button>
            </form>
          </Card>
        </motion.div>

        <Card className="lg:col-span-3">
          <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-end gap-3 justify-between">
            <div>
              <p className="text-[12px] text-ink-tertiary dark:text-zinc-500">Total spent</p>
              <p className="text-[24px] font-semibold text-ink dark:text-zinc-50 tabular-nums">{inr(total)}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
              <Input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
              <Input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
            </div>
          </div>
          {rows.length === 0 ? (
            <EmptyState icon={Wallet} title="No expenses in this range" description="Add what the shop spent today and the dashboard will show your net profit." />
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {rows.map((r) => (
                  <motion.li key={r._id} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={spring} className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-black/[0.04] dark:border-white/[0.06] last:border-0">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-ink dark:text-zinc-100">{r.category}</p>
                      <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 truncate">{r.note ? `${r.note} · ` : ''}{r.userName} · {fmtDateTime(r.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge status="pending">{r.mode}</Badge>
                      <span className="text-[15px] font-semibold tabular-nums text-ink dark:text-zinc-50">{inr(r.amount)}</span>
                      <Button variant="ghost" size="sm" onClick={() => setDeleting(r)}><Trash2 size={15} /></Button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Card>
      </div>
      <ConfirmModal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmRemove}
        loading={delBusy}
        title="Delete expense?"
        confirmLabel="Delete"
        reasonLabel="Reason (optional)"
        message={deleting ? `${inr(deleting.amount)} · ${deleting.category} will be moved to the Recycle Bin.` : ''}
      />
    </DashboardLayout>
  );
}