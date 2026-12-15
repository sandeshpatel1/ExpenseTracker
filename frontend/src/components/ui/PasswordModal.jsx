import { useEffect, useState } from 'react';
import { KeyRound, Eye, EyeOff } from 'lucide-react';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';

/** Dedicated "set new password" dialog. onSubmit(password) must resolve true on success. */
export default function PasswordModal({ open, onClose, name, onSubmit }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setPw('');
      setPw2('');
      setShow(false);
      setErrors({});
      setBusy(false);
    }
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (pw.length < 6) next.pw = 'Minimum 6 characters';
    if (pw2 !== pw) next.pw2 = 'Passwords do not match';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const ok = await onSubmit(pw);
    setBusy(false);
    if (ok) onClose();
  };

  const type = show ? 'text' : 'password';

  return (
    <Modal open={open} onClose={onClose} title="Reset password" width="max-w-sm">
      <form onSubmit={submit} className="space-y-3" autoComplete="off">
        <div className="flex items-center gap-3 pb-1">
          <div className="h-10 w-10 rounded-full bg-brand/10 text-brand flex items-center justify-center shrink-0">
            <KeyRound size={18} />
          </div>
          <p className="text-[13px] text-ink-secondary dark:text-zinc-400">
            Choose a new password for <b className="text-ink dark:text-zinc-100">{name}</b>. They will use it on their next login.
          </p>
        </div>
        <Input label="New password" type={type} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} error={errors.pw} autoFocus />
        <Input label="Confirm password" type={type} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} error={errors.pw2} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="press-feedback inline-flex items-center gap-1.5 text-[12.5px] font-medium text-brand"
        >
          {show ? <EyeOff size={14} /> : <Eye size={14} />} {show ? 'Hide' : 'Show'} passwords
        </button>
        <div className="flex gap-2 pt-1">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" loading={busy}>Save password</Button>
        </div>
      </form>
    </Modal>
  );
}