import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, matchPath } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ImpersonationBanner from '../common/ImpersonationBanner';
import Footer from '../common/Footer';

const PAGE_TITLES = [
  { path: '/dashboard', title: 'Dashboard' },
  { path: '/charges', title: 'Record Charge' },
  { path: '/entries', title: 'Entries' },
  { path: '/expenses', title: 'Expenses' },
  { path: '/superadmin/trash', title: 'Recycle Bin' },
  { path: '/users', title: 'Team' },
  { path: '/settings', title: 'Center Settings' },
  { path: '/profile', title: 'My Profile' },
  { path: '/support', title: 'Help & Support' },
  { path: '/company-master', title: 'Company Master' },
  { path: '/superadmin/dashboard', title: 'Platform Overview' },
  { path: '/superadmin/users', title: 'All Users' },
  { path: '/superadmin/audit-log', title: 'Impersonation Audit Log' },
];

function resolveTitle(pathname) {
  const match = PAGE_TITLES.find((p) => matchPath({ path: p.path, end: true }, pathname));
  return match?.title || '';
}

const PageSpinner = () => (
  <div className="flex justify-center py-24">
    <div className="h-7 w-7 border-[3px] border-black/10 border-t-brand rounded-full animate-spin" />
  </div>
);

export default function AppLayout() {
  const location = useLocation();
  const title = resolveTitle(location.pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile drawer whenever the page changes.
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  return (
    <div className="h-screen h-dvh flex flex-col bg-surface-subtle dark:bg-zinc-950 transition-colors duration-300 overflow-hidden">
      <ImpersonationBanner />

      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {menuOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMenuOpen(false)}
          />
        )}
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

        <div className="relative flex-1 min-w-0 flex flex-col min-h-0">
          <Topbar title={title} onMenu={() => setMenuOpen(true)} />

          <div className="relative flex-1 overflow-y-auto overflow-x-hidden flex flex-col">
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="aurora-blob absolute -top-32 -left-20 h-96 w-96 rounded-full bg-brand/20 dark:bg-brand/10 blur-3xl" />
              <div
                className="aurora-blob absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-purple-300/20 dark:bg-purple-500/10 blur-3xl"
                style={{ animationDelay: '3s' }}
              />
              <div
                className="aurora-blob absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-blue-200/20 dark:bg-blue-500/10 blur-3xl"
                style={{ animationDelay: '6s' }}
              />
            </div>

            <motion.div
              key={location.pathname}
              className="flex-1 min-w-0"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            >
              <Suspense fallback={<PageSpinner />}>
                <Outlet />
              </Suspense>
            </motion.div>

            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}