import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2, RotateCcw } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { getTrashApi, restoreApi } from '../../api/trash';
import { inr, fmtDateTime } from '../../utils/format';

const SECTIONS = [
  { key: 'companies', title: 'Companies', line: (r) => [r.name, `Code ${r.code}`] },
  { key: 'users', title: 'Users', line: (r) => [r.name, `${r.username}@${(r.company?.code || '').toLowerCase()}`] },
  { key: 'entries', title: 'Voided charges', line: (r) => [`${inr(r.amount)} · ${r.service} · ${r.userName}`, `${r.company?.name || ''} · ${r.voidReason || 'no reason'}`] },
  { key: 'expenses', title: 'Deleted expenses', line: (r) => [`${inr(r.amount)} · ${r.category}`, `${r.company?.name || ''} · ${r.deleteReason || 'no reason'}`] },
];

export default function Trash() {
  const [d, setD] = useState(null);
  const load = () => getTrashApi().then((r) => setD(r.data)).catch(() => toast.error('Could not load Recycle Bin'));
  useEffect(() => { load(); }, []);
  const restore = async (type, id) => {
    try { await restoreApi(type, id); toast.success('Restored'); load(); } catch (err) { toast.error(err.response?.data?.message || 'Restore failed'); }
  };
  const empty = d && SECTIONS.every((s) => !d[s.key].length);
  return (
    <DashboardLayout title="Recycle Bin">
      <p className="text-[13px] text-ink-secondary dark:text-zinc-400 mb-4">Nothing is ever erased. Deleted items stay here, and you can restore any of them.</p>
      {empty && <Card><EmptyState icon={Trash2} title="Recycle Bin is empty" description="Deleted companies, users, charges and expenses will appear here." /></Card>}
      <div className="space-y-5">
        {d && SECTIONS.filter((s) => d[s.key].length).map((s) => (
          <Card key={s.key}>
            <p className="px-5 py-3.5 text-[14px] font-semibold text-ink dark:text-zinc-100 border-b border-black/[0.06] dark:border-white/[0.08]">{s.title} ({d[s.key].length})</p>
            {d[s.key].map((r) => {
              const [a, b] = s.line(r);
              return (
                <div key={r._id} className="flex items-center justify-between gap-3 px-5 py-3 border-b border-black/[0.04] dark:border-white/[0.06] last:border-0">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-ink dark:text-zinc-100 truncate">{a}</p>
                    <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 truncate">{b} · {fmtDateTime(r.deletedAt || r.voidedAt || r.updatedAt)}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => restore(s.key, r._id)}><RotateCcw size={13} /> Restore</Button>
                </div>
              );
            })}
          </Card>
        ))}
      </div>
    </DashboardLayout>
  );
}
