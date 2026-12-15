import { useState } from 'react';
import { Phone, Mail, MessageCircle, LifeBuoy, Send } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { APP_NAME, DEVELOPER } from '../../config/brand';

const TOPICS = ['Report a problem', 'Request a change / new feature', 'Billing or subscription', 'Other question'];

function ContactCard({ icon: Icon, title, value, href, external }) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="press-feedback"
    >
      <Card hover className="p-5 flex items-center gap-4">
        <div className="h-11 w-11 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
          <Icon size={20} />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] text-ink-tertiary dark:text-zinc-500">{title}</p>
          <p className="text-[15px] font-semibold text-ink dark:text-zinc-100 truncate">{value}</p>
        </div>
      </Card>
    </a>
  );
}

export default function Support() {
  const { user, effectiveCompany } = useAuth();
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');

  const text =
    `Hi ${DEVELOPER.name},\n\n[${topic}]\n${message.trim() || '(write your message here)'}\n\n` +
    `— ${user?.name || ''} (${user?.username || ''})` +
    `${effectiveCompany?.name ? `, ${effectiveCompany.name}` : ''}`;

  const whatsappUrl = `https://wa.me/${DEVELOPER.whatsapp}?text=${encodeURIComponent(text)}`;
  const mailUrl = `mailto:${DEVELOPER.email}?subject=${encodeURIComponent(`${APP_NAME}: ${topic}`)}&body=${encodeURIComponent(text)}`;

  return (
    <DashboardLayout title="Help & Support">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <LifeBuoy size={22} />
          </div>
          <div>
            <h2 className="text-[18px] font-semibold text-ink dark:text-zinc-100">Need help or want a change?</h2>
            <p className="text-[13px] text-ink-secondary dark:text-zinc-400 mt-0.5">
              {APP_NAME} was designed and developed by <b>{DEVELOPER.name}</b>. Reach out for bugs, new features,
              customisation or any question. Available {DEVELOPER.hours}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ContactCard icon={Phone} title="Call" value={DEVELOPER.phone} href={`tel:${DEVELOPER.phone.replace(/\s/g, '')}`} />
          <ContactCard icon={MessageCircle} title="WhatsApp" value="Chat now" href={`https://wa.me/${DEVELOPER.whatsapp}`} external />
          <ContactCard icon={Mail} title="Email" value={DEVELOPER.email} href={`mailto:${DEVELOPER.email}`} />
        </div>

        <Card className="p-5 sm:p-6 space-y-4">
          <p className="text-[15px] font-semibold text-ink dark:text-zinc-100">Send a request</p>
          <Select label="What do you need?" value={topic} onChange={(e) => setTopic(e.target.value)}>
            {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <label className="block">
            <span className="block text-[13px] font-medium text-ink-secondary dark:text-zinc-400 mb-1.5">Describe it</span>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what happened or what you'd like changed…"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 text-ink dark:text-zinc-100 text-[14px] outline-none focus:border-brand transition-colors resize-y"
            />
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="sm:flex-1">
              <Button className="w-full"><MessageCircle size={16} /> Send on WhatsApp</Button>
            </a>
            <a href={mailUrl} className="sm:flex-1">
              <Button variant="secondary" className="w-full"><Send size={16} /> Send by email</Button>
            </a>
          </div>
          <p className="text-[12px] text-ink-tertiary dark:text-zinc-500">
            Your name, username and center are added to the message automatically so we can help faster.
          </p>
        </Card>
      </div>
    </DashboardLayout>
  );
}