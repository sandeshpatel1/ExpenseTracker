import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, UsersRound } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Card from '../../components/ui/Card';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import EmptyState from '../../components/ui/EmptyState';
import ConfirmModal from '../../components/ui/ConfirmModal';
import PasswordModal from '../../components/ui/PasswordModal';
import UserActions from '../../pages/users/UserActions';
import { useAuth } from '../../context/AuthContext';
import { getUsersApi, createUserApi, updateUserApi, deleteUserApi } from '../../api/users';

const roleName = (r) => (r === 'owner' ? 'Admin' : 'Staff');

export default function UserManagement() {
  const { user, effectiveCompany } = useAuth();
  const myId = String(user?._id || user?.id || '');
  const isMe = (u) => String(u._id) === myId;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirm, setConfirm] = useState(null); // { kind: 'delete' | 'deactivate', u }
  const [busy, setBusy] = useState(false);
  const [pwUser, setPwUser] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: { role: 'staff' } });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await getUsersApi();
      setUsers(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load staff');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCompany?.id]);

  const onCreate = async (values) => {
    try {
      // userRoutes has no requireCompanyScope, so a superadmin managing a center must send the company in the body.
      const payload = effectiveCompany?.id ? { ...values, company: effectiveCompany.id } : values;
      await createUserApi(payload);
      toast.success('Staff account created');
      setModalOpen(false);
      reset({ role: 'staff' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create staff account');
    }
  };

  const setActive = async (u, isActive) => {
    try {
      await updateUserApi(u._id, { isActive });
      toast.success(`${u.name} ${isActive ? 'activated' : 'deactivated'}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update user');
    }
  };

  const onToggle = (u) => (u.isActive ? setConfirm({ kind: 'deactivate', u }) : setActive(u, true));

  const runConfirm = async () => {
    const { kind, u } = confirm;
    setBusy(true);
    try {
      if (kind === 'delete') {
        await deleteUserApi(u._id);
        toast.success('User deleted');
        load();
      } else {
        await setActive(u, false);
      }
      setConfirm(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not complete the action');
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async (password) => {
    try {
      await updateUserApi(pwUser._id, { password });
      toast.success('Password reset');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not reset password');
      return false;
    }
  };

  const SelfNote = () => (
    <p className="text-[12px] text-ink-tertiary dark:text-zinc-500">
      This is you. <Link to="/profile" className="text-brand font-medium">Manage in My Profile</Link>
    </p>
  );

  return (
    <DashboardLayout title="Team">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink dark:text-zinc-100">Your team</p>
          <p className="text-[12px] text-ink-tertiary dark:text-zinc-500">
            {users.length} member{users.length === 1 ? '' : 's'}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="shrink-0">
          <Plus size={16} /> Add Staff
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="p-10 text-center text-ink-tertiary text-[13px]">Loading…</div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No staff accounts yet"
            description="Add staff so they can log in to this dashboard."
            action={<Button onClick={() => setModalOpen(true)}>Add Staff</Button>}
          />
        ) : (
          <>
            {/* Phones: one card per member */}
            <ul className="md:hidden divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {users.map((u) => (
                <li key={u._id} className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-brand/10 text-brand flex items-center justify-center font-semibold shrink-0">
                      {(u.name || '?')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 truncate">
                        {u.name}
                        {isMe(u) && <span className="ml-1.5 text-[11px] font-medium text-brand">(You)</span>}
                      </p>
                      <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 truncate">@{u.username}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge status={u.isActive ? 'active' : 'cancelled'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                      <span className="text-[11px] text-ink-tertiary dark:text-zinc-500">{roleName(u.role)}</span>
                    </div>
                  </div>
                  {isMe(u) ? <SelfNote /> : <UserActions u={u} onToggle={onToggle} onPassword={setPwUser} onDelete={(x) => setConfirm({ kind: 'delete', u: x })} />}
                </li>
              ))}
            </ul>

            {/* Tablet / desktop: table */}
            <div className="hidden md:block">
              <Table columns={['Name', 'Username', 'Role', 'Status', 'Actions']}>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-black/[0.04] dark:border-white/[0.06] last:border-0">
                    <td className="px-4 py-3 text-[14px] font-medium text-ink dark:text-zinc-100">
                      {u.name}
                      {isMe(u) && <span className="ml-1.5 text-[11px] font-medium text-brand">(You)</span>}
                    </td>
                    <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-400">{u.username}</td>
                    <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-400">{roleName(u.role)}</td>
                    <td className="px-4 py-3">
                      <Badge status={u.isActive ? 'active' : 'cancelled'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {isMe(u) ? <SelfNote /> : <UserActions u={u} onToggle={onToggle} onPassword={setPwUser} onDelete={(x) => setConfirm({ kind: 'delete', u: x })} />}
                    </td>
                  </tr>
                ))}
              </Table>
            </div>
          </>
        )}
      </Card>

      {/* Compact add-staff dialog */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Staff" width="max-w-sm">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-3" autoComplete="off">
          <Input label="Full Name" error={errors.name?.message} {...register('name', { required: 'Name is required' })} />
          <Input
            label="Username (no @)"
            autoComplete="off"
            autoCapitalize="none"
            error={errors.username?.message}
            {...register('username', { required: 'Username is required', pattern: { value: /^[a-z0-9._-]{3,30}$/i, message: '3-30 letters, numbers, . - _' } })}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'Minimum 6 characters' } })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone (optional)" inputMode="tel" {...register('phone')} />
            <Select label="Role" {...register('role')}>
              <option value="staff">Staff</option>
              <option value="owner">Admin</option>
            </Select>
          </div>
          <Button type="submit" className="w-full">Create Account</Button>
        </form>
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        loading={busy}
        title={confirm?.kind === 'delete' ? 'Delete user?' : 'Deactivate user?'}
        confirmLabel={confirm?.kind === 'delete' ? 'Delete' : 'Deactivate'}
        message={
          confirm?.kind === 'delete'
            ? `${confirm?.u?.name} will be signed out for good. Their past entries are kept and the account can be restored from the Recycle Bin.`
            : `${confirm?.u?.name} will be signed out and cannot log in until you activate them again.`
        }
      />

      <PasswordModal open={!!pwUser} onClose={() => setPwUser(null)} name={pwUser?.name} onSubmit={savePassword} />
    </DashboardLayout>
  );
}