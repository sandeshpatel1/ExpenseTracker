import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, ListChecks, Ban } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import EmptyState from '../../components/ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { getEntriesApi, voidEntryApi, editEntryApi } from '../../api/entries';
import { getUsersApi } from '../../api/users';
import { inr, fmtDateTime, todayStr } from '../../utils/format';

export default function Entries() {
  const { user, effectiveCompany } = useAuth();
  const isSuper = user?.role === 'superadmin';
  const [sp] = useSearchParams(); // dashboard stats link here with ?from&to&user&mode
  const [editing, setEditing] = useState(null);
  const [f, setF] = useState({
    from: sp.get('from') || todayStr(),
    to: sp.get('to') || todayStr(),
    user: sp.get('user') || '',
    mode: sp.get('mode') || '',
    text: '',
  });
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [voiding, setVoiding] = useState(null);
  const [reason, setReason] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = async () => {
    setLoading(true);
    try {
      const r = await getEntriesApi(Object.fromEntries(Object.entries(f).filter(([, v]) => v)));
      setRows(r.data);
      setTotal(r.total);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load entries');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { getUsersApi().then((r) => setStaff(r.data)).catch(() => {}); }, [effectiveCompany?.id]);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [f, effectiveCompany?.id]);

  const saveEdit = async () => {
    try {
      await editEntryApi(editing._id, { service: editing.service, amount: editing.amount, customer: editing.customer, note: editing.note, mode: editing.mode });
      toast.success('Entry corrected (original values logged)');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not edit entry');
    }
  };

  const doVoid = async () => {
    try {
      await voidEntryApi(voiding._id, reason);
      toast.success('Entry voided');
      setVoiding(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not void entry');
    }
  };

  const exportCsv = () => {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = ['Date,Staff,Service,Customer,Note,Mode,Amount', ...rows.map((r) => [fmtDateTime(r.createdAt), r.userName, r.service, r.customer, r.note, r.mode, r.amount].map(q).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `charges_${f.from}_${f.to}.csv`;
    a.click();
  };

  return (
    <DashboardLayout title="Entries">
      <Card className="p-4 sm:p-5 mb-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="From" type="date" value={f.from} max={f.to || undefined} onChange={set('from')} />
          <Input label="To" type="date" value={f.to} min={f.from || undefined} onChange={set('to')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
          <Select label="Team member" value={f.user} onChange={set('user')}>
            <option value="">Everyone</option>
            {staff.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </Select>
          <Select label="Paid by" value={f.mode} onChange={set('mode')}>
            <option value="">All</option><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option>
          </Select>
          <Input label="Search" placeholder="note, customer…" value={f.text} onChange={set('text')} />
        </div>
      </Card>

      <div className="flex items-center justify-between mb-3 px-1">
        <p className="text-[14px] text-ink-secondary dark:text-zinc-400"><b className="text-ink dark:text-zinc-100 text-[18px]">{inr(total)}</b> across {rows.length} charges</p>
        <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!rows.length}><Download size={14} /> Export CSV</Button>
      </div>

      <Card>
        {loading ? (
          <div className="p-10 text-center text-ink-tertiary text-[13px]">Loading…</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={ListChecks} title="No charges in this range" description="Try widening the dates or clearing the filters." />
        ) : (
          <Table columns={['When', 'Staff', 'Service', 'Note', 'Mode', 'Amount', '']}>
            {rows.map((r) => (
              <tr key={r._id} className="border-b border-black/[0.04] dark:border-white/[0.06] last:border-0">
                <td className="px-4 py-3 text-[12px] text-ink-tertiary whitespace-nowrap">{fmtDateTime(r.createdAt)}</td>
                <td className="px-4 py-3 text-[14px] font-medium text-ink dark:text-zinc-100">{r.userName}</td>
                <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-300">{r.service}{r.customer && <span className="text-ink-tertiary"> · {r.customer}</span>}</td>
                <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-300 max-w-[260px] truncate" title={r.note}>{r.note}</td>
                <td className="px-4 py-3"><Badge status="pending">{r.mode}</Badge></td>
                <td className="px-4 py-3 text-[14px] font-semibold tabular-nums text-ink dark:text-zinc-100">{inr(r.amount)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {isSuper && <Button variant="ghost" size="sm" onClick={() => setEditing({ ...r })}>Edit</Button>}
                  <Button variant="ghost" size="sm" onClick={() => setVoiding(r)}><Ban size={13} /> Void</Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={!!voiding} onClose={() => setVoiding(null)} title="Void this entry?">
        <div className="space-y-4">
          <p className="text-[13px] text-ink-secondary dark:text-zinc-400">
            {voiding && `${inr(voiding.amount)} · ${voiding.service} by ${voiding.userName}`}. It stays in the audit trail but no longer counts toward totals.
          </p>
          <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Entered twice by mistake" />
          <Button variant="danger" className="w-full" disabled={!reason.trim()} onClick={doVoid}>Void entry</Button>
        </div>
      </Modal>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Correct this entry">
        {editing && (
          <div className="space-y-3">
            <Input label="Service" value={editing.service} onChange={(e) => setEditing({ ...editing, service: e.target.value })} />
            <Input label="Amount (₹)" type="number" value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} />
            <Input label="Customer" value={editing.customer || ''} onChange={(e) => setEditing({ ...editing, customer: e.target.value })} />
            <Input label="Note" value={editing.note} onChange={(e) => setEditing({ ...editing, note: e.target.value })} />
            <Button className="w-full" onClick={saveEdit}>Save correction</Button>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}