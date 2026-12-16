import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Moon, Sun, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import SpendoLogo from '../../components/common/SpendoLogo';
import { APP_NAME, APP_TAGLINE } from '../../config/brand';

// One place that decides where each role lands after sign-in.
const landingPathForRole = (role) =>
  role === 'superadmin' ? '/superadmin/dashboard' : role === 'staff' ? '/charges' : '/dashboard';

export default function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const onLogin = async (values) => {
    setLoading(true);
    try {
      const user = await login(values.username, values.password);
      toast.success('Welcome back');
      navigate(landingPathForRole(user?.role));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-subtle dark:bg-zinc-950 px-4 relative overflow-hidden transition-colors duration-300">
      <div className="pointer-events-none absolute inset-0">
        <div className="aurora-blob absolute -top-32 -left-20 h-96 w-96 rounded-full bg-brand/20 dark:bg-brand/10 blur-3xl" />
        <div className="aurora-blob absolute bottom-0 right-0 h-[26rem] w-[26rem] rounded-full bg-purple-300/20 dark:bg-purple-500/10 blur-3xl" style={{ animationDelay: '4s' }} />
      </div>

      <button
        onClick={toggleTheme}
        className="press-feedback absolute top-5 right-5 h-10 w-10 rounded-full flex items-center justify-center text-ink-secondary dark:text-zinc-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
        title="Toggle theme"
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="relative w-full max-w-[420px]"
      >
        <div className="flex flex-col items-center mb-8">
          <motion.div
            initial={{ scale: 0.6, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.15 }}
            className="mb-4 drop-shadow-lg"
          >
            <SpendoLogo size={64} />
          </motion.div>
          <h1 className="text-[28px] font-semibold text-ink dark:text-zinc-50 display-text">{APP_NAME}</h1>
          <p className="text-[14px] text-ink-secondary dark:text-zinc-400 mt-1">{APP_TAGLINE}</p>
        </div>

        <form
          onSubmit={handleSubmit(onLogin)}
          className="glass-card bg-white/80 dark:bg-zinc-900/70 backdrop-blur-xl rounded-2xl border border-black/[0.06] dark:border-white/[0.08] shadow-card p-7 space-y-4"
        >
          <Input
            label="Username"
            placeholder="name@company"
            autoCapitalize="none"
            autoComplete="username"
            error={errors.username?.message}
            {...register('username', { required: 'Username is required' })}
          />
          <p className="text-[12px] text-ink-tertiary dark:text-zinc-500 -mt-2">
            Sign in as <span className="font-medium">yourname@companycode</span>
          </p>

          <label className="block min-w-0">
            <span className="block text-[13px] font-medium text-ink-secondary dark:text-zinc-400 mb-1.5">Password</span>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="current-password"
                className={`block w-full min-w-0 max-w-full pl-3.5 pr-12 py-2.5 rounded-xl border text-[14px] bg-white dark:bg-zinc-900 text-ink dark:text-zinc-100 outline-none transition-colors ${
                  errors.password ? 'border-red-400 focus:border-red-500' : 'border-black/10 dark:border-white/10 focus:border-brand'
                }`}
                {...register('password', { required: 'Password is required' })}
              />
              <div className="absolute inset-y-0 right-1.5 flex items-center">
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  title={showPw ? 'Hide password' : 'Show password'}
                  className="press-feedback h-8 w-8 rounded-full flex items-center justify-center text-ink-tertiary dark:text-zinc-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {errors.password && <span className="block text-[12px] text-red-500 mt-1">{errors.password.message}</span>}
          </label>

          <Button type="submit" className="w-full" loading={loading}>
            Sign In
          </Button>
        </form>
      </motion.div>
    </div>
  );
}