const iso = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => new Date(`${s}T00:00:00Z`);

export const todayStr = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: process.env.APP_TIMEZONE ?? 'Africa/Nairobi' }).format(new Date());

export const isValidDate = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s).getTime()) && iso(parse(s)) === s;

export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
/** Weeks run Sunday to Saturday. */
export const weekStart = (s: string) => addDays(s, -parse(s).getUTCDay());
export const monthStart = (s: string) => `${s.slice(0, 7)}-01`;
export const monthEnd = (s: string) => {
  const d = parse(s);
  return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
};

export function parseRange(from?: string, to?: string) {
  const t = todayStr();
  const f = from && isValidDate(from) ? from : monthStart(t);
  const e = to && isValidDate(to) ? to : t;
  return f <= e ? { from: f, to: e } : { from: e, to: f };
}
