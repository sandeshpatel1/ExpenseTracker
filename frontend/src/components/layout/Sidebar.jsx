import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, ListChecks, UsersRound, Settings as SettingsIcon, Building2, ShieldAlert, LogOut, UserCircle, Wallet, Trash2 } from 'lucide-react';
import CompanyLogo from '../common/CompanyLogo';
import { useAuth } from '../../context/AuthContext';
import { roleLabel } from '../../utils/format';

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-medium transition-all duration-200 press-feedback ${
    isActive
      ? 'bg-brand/10 text-brand dark:bg-brand/15'
      : 'text-ink-secondary hover:bg-black/[0.04] hover:text-ink dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100'
  }`;

export default function Sidebar() {
  const { user, logout, managingCompany, stopManaging, effectiveCompany } = useAuth();
  const navigate = useNavigate();
  const isSuperadmin = user?.role === 'superadmin';
  const isManaging = isSuperadmin && !!managingCompany;
  const showTenantNav = !isSuperadmin || isManaging;
  const isAdmin = user?.role === 'owner' || isManaging;

  return (
    <aside className="glass w-64 shrink-0 h-full flex flex-col border-r border-black/[0.06] dark:border-white/[0.08]">
      <div className="flex items-center gap-3 px-5 py-5">
        <CompanyLogo company={showTenantNav ? effectiveCompany : null} />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-ink dark:text-zinc-100 truncate">{showTenantNav ? effectiveCompany?.name : 'Platform Admin'}</p>
          <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 capitalize">{isManaging ? 'superadmin · managing' : roleLabel(user?.role)}</p>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {showTenantNav && (
          <>
            {isAdmin && <NavLink to="/dashboard" className={linkClass}><LayoutDashboard size={18} /> Dashboard</NavLink>}
            {!isSuperadmin && <NavLink to="/charges" className={linkClass}><PlusCircle size={18} /> Record Charge</NavLink>}
            {isAdmin && <NavLink to="/entries" className={linkClass}><ListChecks size={18} /> Entries</NavLink>}
            {isAdmin && <NavLink to="/expenses" className={linkClass}><Wallet size={18} /> Expenses</NavLink>}
            {isAdmin && <NavLink to="/users" className={linkClass}><UsersRound size={18} /> Team</NavLink>}
            {isAdmin && <NavLink to="/settings" className={linkClass}><SettingsIcon size={18} /> Center Settings</NavLink>}
          </>
        )}
        {isSuperadmin && !isManaging && (
          <>
            <NavLink to="/superadmin/dashboard" className={linkClass}><LayoutDashboard size={18} /> Dashboard</NavLink>
            <NavLink to="/company-master" className={linkClass}><Building2 size={18} /> Company Master</NavLink>
            <NavLink to="/superadmin/users" className={linkClass}><UsersRound size={18} /> All Users</NavLink>
            <NavLink to="/superadmin/audit-log" className={linkClass}><ShieldAlert size={18} /> Audit Log</NavLink>
            <NavLink to="/superadmin/trash" className={linkClass}><Trash2 size={18} /> Recycle Bin</NavLink>
          </>
        )}
        <NavLink to="/profile" className={linkClass}><UserCircle size={18} /> My Profile</NavLink>
      </nav>

      <div className="px-6 pb-3">
        <p className="text-[11px] leading-relaxed text-ink-tertiary dark:text-zinc-600">
          {isManaging
            ? 'You have full admin-level access to this center while managing it. Writes are audit-logged.'
            : isSuperadmin
              ? 'Pick "Manage" on any center in Company Master to open it directly.'
              : 'Need branding, plan or account changes? Ask your platform admin.'}
        </p>
      </div>

      <div className="px-3 pb-4 space-y-1">
        {isManaging && (
          <button
            onClick={() => { stopManaging(); navigate('/company-master'); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-medium text-ink-secondary hover:bg-black/[0.04] dark:text-zinc-400 dark:hover:bg-white/[0.06] transition-colors duration-200 press-feedback"
          >
            <Building2 size={18} /> Back to Platform Admin
          </button>
        )}
        <button
          onClick={() => { logout(); navigate('/login'); }}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-medium text-red-500 dark:text-red-400 hover:bg-red-500/10 dark:hover:bg-red-500/15 transition-colors duration-200 press-feedback"
        >
          <LogOut size={18} /> Log Out
        </button>
      </div>
    </aside>
  );
}
