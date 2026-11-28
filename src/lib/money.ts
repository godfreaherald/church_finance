export const toCents = (v: string | number) => Math.round(Number(v) * 100);
export const fmt = (v: string | number) =>
  Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtCents = (c: number) => fmt(c / 100);
