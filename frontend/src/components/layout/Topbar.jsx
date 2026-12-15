import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Moon, Sun, Search, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import CommandPalette from '../common/CommandPalette';

export default function Topbar({ title, onMenu }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const iconBtn =
    'press-feedback h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-ink-secondary dark:text-zinc-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]';

  return (
    <>
      <header className="glass sticky top-0 z-20 flex items-center justify-between gap-2 px-3 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={onMenu} className={`${iconBtn} lg:hidden -ml-1`} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <h1 className="text-[18px] sm:text-[20px] font-semibold text-ink dark:text-zinc-100 display-text truncate">{title}</h1>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
          <button
            onClick={() => setPaletteOpen(true)}
            className="press-feedback flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-full text-ink-secondary dark:text-zinc-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.06] text-[13px]"
            title="Search (Ctrl+K)"
            aria-label="Search"
          >
            <Search size={16} />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] text-ink-tertiary dark:text-zinc-500">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={toggleTheme}
            className={iconBtn}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            onClick={() => navigate('/profile')}
            className="press-feedback flex items-center gap-3 sm:pl-2 pr-0.5 py-1 rounded-full hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            title="View profile"
          >
            <div className="text-right hidden sm:block">
              <p className="text-[13px] font-medium text-ink dark:text-zinc-100 leading-tight">{user?.name}</p>
              <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 leading-tight">{user?.username}</p>
            </div>
            <div className="h-9 w-9 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-[13px] font-semibold text-ink-secondary dark:text-zinc-300 overflow-hidden shrink-0">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                (user?.name || '?')[0]?.toUpperCase()
              )}
            </div>
          </button>

          <button onClick={logout} className={iconBtn} title="Log out" aria-label="Log out">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}