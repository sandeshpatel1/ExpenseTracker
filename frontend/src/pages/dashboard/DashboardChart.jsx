import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { inr } from '../../utils/format';

export default function DashboardChart({ data }) {
  return (
    <ResponsiveContainer>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--brand-color)" stopOpacity={0.35} />
            <stop offset="1" stopColor="var(--brand-color)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.15)" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#86868B' }} axisLine={false} tickLine={false} width={48} />
        <Tooltip formatter={(v) => inr(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.12)' }} />
        <Area type="monotone" dataKey="total" name="Collected" stroke="var(--brand-color)" strokeWidth={3} fill="url(#g)" isAnimationActive={false} />
        <Area type="monotone" dataKey="expense" name="Expenses" stroke="#FF453A" strokeWidth={2} fill="none" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}