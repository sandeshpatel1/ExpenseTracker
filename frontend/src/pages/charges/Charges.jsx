import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Receipt, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { createEntryApi, getMyEntriesApi } from '../../api/entries';
import { inr, fmtDateTime } from '../../utils/format';

const spring = { type: 'spring', stiffness: 260, damping: 22 };

// Deliberately shows NO totals: staff see only what they themselves recorded today.
export default function Charges() {
  const { user } = useAuth();
  const services = user?.company?.settings?.services || [];
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    defaultValues: { service: services[0]?.name || 'Other', amount: services[0]?.price ?? '', mode: 'cash' },
  });
  const [list, setList] = useState([]);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(0);
  const [clientId, setClientId] = useState(() => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())));

  const load = () => getMyEntriesApi().then((r) => setList(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const onService = (e) => {
    const s = services.find((x) => x.name === e.target.value);
    if (s) setValue('amount', s.price);
  };

  const onSubmit = async (v) => {
    setSaving(true);
    try {
      await createEntryApi({ ...v, amount: Number(v.amount), clientId });
      setClientId(crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
      toast.success('Charge recorded');
      setFlash((n) => n + 1);
      reset({ service: v.service, amount: services.find((x) => x.name === v.service)?.price ?? '', mode: v.mode, note: '', customer: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save charge');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Record Charge">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="lg:col-span-2">
          <Card glass className="p-6 relative overflow-hidden">
            <AnimatePresence>
              {flash > 0 && (
                <motion.div
                  key={flash}
                  initial={{ opacity: 0.9, scale: 0.4 }}
                  animate={{ opacity: 0, scale: 2.2 }}
                  transition={{ duration: 0.8 }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center text-green-500"
                >
                  <CheckCircle2 size={96} />
                </motion.div>
              )}
            </AnimatePresence>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Select label="Service" {...register('service', { onChange: onService })}>
                {services.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                <option value="Other">Other</option>
              </Select>
              <Input label="Amount charged (₹)" type="number" min="0" step="any" inputMode="decimal" error={errors.amount?.message} {...register('amount', { required: 'Enter the amount', min: { value: 0, message: 'Cannot be negative' } })} />
              <Input label="Customer name (optional)" {...register('customer')} />
              <Input label="What was this for?" placeholder="e.g. Child Aadhaar biometric update" error={errors.note?.message} {...register('note', { required: 'A note is required' })} />
              <Select label="Paid by" {...register('mode')}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
              </Select>
              <Button type="submit" className="w-full" size="lg" loading={saving}>Save charge</Button>
            </form>
          </Card>
        </motion.div>

        <Card className="lg:col-span-3">
          <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <p className="text-[14px] font-semibold text-ink dark:text-zinc-100">Your entries today</p>
          </div>
          {list.length === 0 ? (
            <EmptyState icon={Receipt} title="Nothing recorded yet" description="Charges you save will appear here." />
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {list.map((e) => (
                  <motion.li key={e._id} layout initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={spring} className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-black/[0.04] dark:border-white/[0.06] last:border-0">
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-ink dark:text-zinc-100 truncate">{e.service}{e.customer ? ` · ${e.customer}` : ''}</p>
                      <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 truncate">{e.note} · {fmtDateTime(e.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <Badge status="pending">{e.mode}</Badge>
                      <span className="text-[15px] font-semibold text-ink dark:text-zinc-50 tabular-nums">{inr(e.amount)}</span>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
