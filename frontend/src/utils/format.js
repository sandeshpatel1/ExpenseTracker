export const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');
export const fmtDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
export const todayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export const roleLabel = (r) => (r === 'owner' ? 'admin' : r);
