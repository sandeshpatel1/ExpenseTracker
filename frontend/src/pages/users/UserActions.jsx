import { KeyRound, UserX, UserCheck, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function UserActions({ u, onToggle, onPassword, onDelete }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => onToggle(u)}>
        {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
        {u.isActive ? 'Deactivate' : 'Activate'}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onPassword(u)}>
        <KeyRound size={14} /> Password
      </Button>
      <Button variant="secondary" size="sm" className="!text-red-500" onClick={() => onDelete(u)}>
        <Trash2 size={14} /> Delete
      </Button>
    </div>
  );
}