import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import ImagePicker from '../../components/common/ImagePicker';
import { useAuth } from '../../context/AuthContext';
import { getCompanyByIdApi, updateCompanyApi } from '../../api/companies';

export default function Settings() {
  const { user, setUser, effectiveCompany } = useAuth();
  const id = effectiveCompany?.id || effectiveCompany?._id;
  const [c, setC] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCompanyByIdApi(id).then((r) => setC(r.data)).catch(() => toast.error('Could not load settings'));
  }, [id]);
  if (!c) return <DashboardLayout title="Center Settings"><div className="h-28 rounded-xl2 bg-white dark:bg-zinc-900 animate-pulse" /></DashboardLayout>;

  const services = c.settings?.services || [];
  const setService = (i, k, v) => setC({ ...c, settings: { ...c.settings, services: services.map((s, j) => (j === i ? { ...s, [k]: v } : s)) } });
  const setBrand = (k, v) => setC({ ...c, branding: { ...c.branding, [k]: v } });
  const setContact = (k, v) => setC({ ...c, contact: { ...c.contact, [k]: v } });

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await updateCompanyApi(id, {
        contact: c.contact,
        branding: { logoUrl: c.branding.logoUrl, primaryColor: c.branding.primaryColor, tagline: c.branding.tagline },
        services: services.filter((s) => s.name?.trim()),
      });
      document.documentElement.style.setProperty('--brand-color', data.branding.primaryColor);
      if (user.role === 'owner') {
        const merged = { ...user, company: { ...user.company, branding: data.branding, settings: data.settings } };
        localStorage.setItem('ct_user', JSON.stringify(merged));
        setUser(merged);
      }
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Center Settings">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <p className="text-[15px] font-semibold text-ink dark:text-zinc-100">Services & prices</p>
          <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 -mt-2">Staff pick from this list; the amount stays editable per charge.</p>
          <AnimatePresence initial={false}>
            {services.map((s, i) => (
              <motion.div key={i} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="flex items-end gap-2">
                <div className="flex-1"><Input label={i === 0 ? 'Service' : undefined} value={s.name} onChange={(e) => setService(i, 'name', e.target.value)} /></div>
                <div className="w-28"><Input label={i === 0 ? 'Price ₹' : undefined} type="number" min="0" value={s.price} onChange={(e) => setService(i, 'price', e.target.value)} /></div>
                <Button variant="ghost" size="sm" className="mb-1" onClick={() => setC({ ...c, settings: { ...c.settings, services: services.filter((_, j) => j !== i) } })}><Trash2 size={15} /></Button>
              </motion.div>
            ))}
          </AnimatePresence>
          <Button variant="secondary" size="sm" onClick={() => setC({ ...c, settings: { ...c.settings, services: [...services, { name: '', price: 0 }] } })}><Plus size={14} /> Add service</Button>
        </Card>

        <Card className="p-6 space-y-4">
          <p className="text-[15px] font-semibold text-ink dark:text-zinc-100">Branding & contact</p>
          <ImagePicker label="Logo" value={c.branding?.logoUrl} onChange={(v) => setBrand('logoUrl', v)} shape="square" size={80} />
          <Input label="Tagline" value={c.branding?.tagline || ''} onChange={(e) => setBrand('tagline', e.target.value)} />
          <label className="block">
            <span className="block text-[13px] font-medium text-ink-secondary dark:text-zinc-400 mb-1.5">Brand colour</span>
            <input type="color" value={c.branding?.primaryColor || '#0A84FF'} onChange={(e) => setBrand('primaryColor', e.target.value)} className="h-11 w-20 rounded-lg border border-black/10 dark:border-white/10 cursor-pointer bg-transparent" />
          </label>
          <Input label="Phone" value={c.contact?.phone || ''} onChange={(e) => setContact('phone', e.target.value)} />
          <Input label="Address" value={c.contact?.address || ''} onChange={(e) => setContact('address', e.target.value)} />
        </Card>
      </div>
      <div className="mt-6"><Button onClick={save} loading={saving}>Save settings</Button></div>
    </DashboardLayout>
  );
}
