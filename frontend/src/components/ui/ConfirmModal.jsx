import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';
import Input from './Input';

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  variant = 'danger',
  loading = false,
  reasonLabel,
}) {
  const [reason, setReason] = useState('');
  useEffect(() => { if (open) setReason(''); }, [open]);

  return (
    <Modal open={open} onClose={onClose} title={title} width="max-w-sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${variant === 'danger' ? 'bg-red-500/10 text-red-500' : 'bg-brand/10 text-brand'}`}>
            <AlertTriangle size={18} />
          </div>
          <p className="text-[13.5px] leading-relaxed text-ink-secondary dark:text-zinc-400">{message}</p>
        </div>
        {reasonLabel && <Input label={reasonLabel} value={reason} onChange={(e) => setReason(e.target.value)} />}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button variant={variant} className="flex-1" loading={loading} onClick={() => onConfirm(reason)}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}