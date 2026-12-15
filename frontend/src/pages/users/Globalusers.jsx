import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { getCompaniesApi } from '../../api/companies';

export default function GlobalUsers() {
  const { user } = useAuth();
  const myId = String(user?._id || user?.id || '');
  const [searchParams] = useSearchParams();
  const initialCompany = searchParams.get('company') || '';

  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyFilter, setCompanyFilter] = useState(initialCompany);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pwUser, setPwUser] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { role: 'staff', company: initialCompany },
  });

  const loadCompanies = async () => {
    try {
      const { data } = await getCompaniesApi();
      setCompanies(data);
    } catch {
      /* dropdown is a convenience */
    }
  };

  const loadUsers = async (company) => {
    setLoading(true);
    try {
      const { data } = await getUsersApi(company ? { company } : undefined);
      setUsers(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
    loadUsers(initialCompany || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = () => loadUsers(companyFilter || undefined);

  const onFilterChange = (e) => {
    setCompanyFilter(e.target.value);
    loadUsers(e.target.value || undefined);
  };

  const onCreate = async (values) => {
    try {
      await createUserApi(values);
      toast.success('Login created');
      setModalOpen(false);
      reset({ role: 'staff', company: companyFilter });
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create login');
    }
  };

  const setActive = async (u, isActive) => {
    try {
      await updateUserApi(u._id, { isActive });
      toast.success(`${u.name} ${isActive ? 'activated' : 'deactivated'}`);
      refresh();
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
        refresh();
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

  const centerOptions = companies.map((c) => (
    <option key={c._id} value={c._id}>{c.name} ({c.code})</option>
  ));

  return (
    <DashboardLayout title="All Users">
      <div className="flex flex-col sm:flex-row gap-3 justify-between mb-4">
        <Select value={companyFilter} onChange={onFilterChange} className="sm:w-72">
          <option value="">All centers</option>
          {centerOptions}
        </Select>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Create Login
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="p-10 text-center text-ink-tertiary text-[13px]">Loading…</div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No users found"
            description="Create a login for a center's admin or staff."
            action={<Button onClick={() => setModalOpen(true)}>Create Login</Button>}
          />
        ) : (
          <Table columns={['Name', 'Username', 'Center', 'Role', 'Status', 'Created', 'Last Login', 'Actions']}>
            {users.map((u) => {
              const protectedRow = u.role === 'superadmin' || String(u._id) === myId;
              return (
                <tr key={u._id} className="border-b border-black/[0.04] dark:border-white/[0.06] last:border-0">
                  <td className="px-4 py-3 text-[14px] font-medium text-ink dark:text-zinc-100 whitespace-nowrap">{u.name}</td>
                  <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-400">{u.username}</td>
                  <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-400 whitespace-nowrap">{u.company?.name || '—'}</td>
                  <td className="px-4 py-3 text-[13px] text-ink-secondary dark:text-zinc-400 capitalize">{u.role === 'owner' ? 'admin' : u.role}</td>
                  <td className="px-4 py-3">
                    <Badge status={u.isActive ? 'active' : 'cancelled'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-ink-tertiary whitespace-nowrap">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-[12px] text-ink-tertiary whitespace-nowrap">
                    {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {protectedRow ? (
                      <span className="text-[12px] text-ink-tertiary">Protected</span>
                    ) : (
                      <UserActions u={u} onToggle={onToggle} onPassword={setPwUser} onDelete={(x) => setConfirm({ kind: 'delete', u: x })} />
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Login" width="max-w-sm">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-3" autoComplete="off">
          <Select label="Center" error={errors.company?.message} {...register('company', { required: 'Choose a center' })}>
            <option value="">Select a center</option>
            {centerOptions}
          </Select>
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
          <Button type="submit" className="w-full">Create Login</Button>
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