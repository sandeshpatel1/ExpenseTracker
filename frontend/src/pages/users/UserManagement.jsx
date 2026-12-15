import { deleteUserApi } from '../../api/users';
import { useEffect, useState } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { getUsersApi, createUserApi, updateUserApi } from '../../api/users';

export default function UserManagement() {
  const { effectiveCompany } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { role: 'staff' },
  });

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
      // userRoutes.js has no requireCompanyScope middleware, and createUser
      // reads `company` from the request BODY (not the ?company= query
      // param the axios interceptor adds automatically). So when a
      // superadmin is managing a center, we must attach it here explicitly —
      // real owners/managers don't need this, the backend uses their own
      // req.user.company instead.
      const payload = effectiveCompany?.id
        ? { ...values, company: effectiveCompany.id }
        : values;
      await createUserApi(payload);
      toast.success('Staff account created');
      setModalOpen(false);
      reset();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create staff account');
    }
  };

  const removeUser = async (u) => {
    if (!window.confirm(`Delete ${u.name}? They are signed out for good, but their past entries and the account are kept (restorable from the Recycle Bin).`)) return;
    try {
      await deleteUserApi(u._id);
      toast.success('User deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete user');
    }
  };

  const resetPw = async (u) => {
    const password = window.prompt(`New password for ${u.name} (6+ characters)`);
    if (!password) return;
    try {
      await updateUserApi(u._id, { password });
      toast.success('Password reset');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not reset password');
    }
  };

  const toggleActive = async (u) => {
    try {
      await updateUserApi(u._id, { isActive: !u.isActive });
      toast.success(`${u.name} ${u.isActive ? 'deactivated' : 'activated'}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update user');
    }
  };

  return (
    <DashboardLayout title="Staff & Users">
      <div className="flex justify-end mb-4">
        <Button onClick={() => setModalOpen(true)}>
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
          <Table columns={['Name', 'Username', 'Role', 'Status', 'Actions']}>
            {users.map((u) => (
              <tr key={u._id} className="border-b border-black/[0.04] last:border-0">
                <td className="px-4 py-3 text-[14px] font-medium text-ink">{u.name}</td>
                <td className="px-4 py-3 text-[13px] text-ink-secondary">{u.username}</td>
                <td className="px-4 py-3 text-[13px] text-ink-secondary capitalize">{u.role === 'owner' ? 'admin' : u.role}</td>
                <td className="px-4 py-3">
                  <Badge status={u.isActive ? 'active' : 'cancelled'}>
                    {u.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Button variant="secondary" size="sm" onClick={() => toggleActive(u)}>
                    {u.isActive ? 'Deactivate' : 'Activate'}
                  </Button>{' '}
                  <Button variant="secondary" size="sm" onClick={() => resetPw(u)}>
                    Reset password
                  </Button>{' '}
                  <Button variant="secondary" size="sm" onClick={() => removeUser(u)}>
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Staff Account">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
          <Input
            label="Full Name"
            error={errors.name?.message}
            {...register('name', { required: 'Name is required' })}
          />
          <Input
            label="Username (no @)"
            error={errors.username?.message}
            {...register('username', { required: 'Username is required', pattern: { value: /^[a-z0-9._-]{3,30}$/i, message: '3-30 letters, numbers, . - _ (no @)' } })}
          />
          <Input
            label="Password"
            type="password"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 6, message: 'Minimum 6 characters' },
            })}
          />
          <Input label="Phone (optional)" {...register('phone')} />
          <Select label="Role" {...register('role')}>
            <option value="owner">Admin</option>
            <option value="staff">Staff</option>
          </Select>
          <Button type="submit" className="w-full">
            Create Account
          </Button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}