import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Wallet, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Footer from '../../components/common/Footer';

// One place that decides where each role lands after sign-in.
const landingPathForRole = (role) =>
  role === 'superadmin' ? '/superadmin/dashboard' : role === 'staff' ? '/charges' : '/dashboard';

export default function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [loading, setLoading] = useState(false);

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
            className="h-14 w-14 rounded-2xl bg-brand flex items-center justify-center mb-4 shadow-card"
          >
            <Wallet className="text-white" size={26} />
          </motion.div>
          <h1 className="text-[26px] font-semibold text-ink dark:text-zinc-50 display-text">CyberTrack</h1>
          <p className="text-[14px] text-ink-secondary dark:text-zinc-400 mt-1">Every rupee, accounted for</p>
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
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required' })}
          />
          <Button type="submit" className="w-full" loading={loading}>
            Sign In
          </Button>
        </form>
    
      </motion.div>
    </div>
  );
}
