export const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const nfInt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function readToken(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function formatInt(n) {
  if (n == null || Number.isNaN(n)) return '–';
  return nfInt.format(Math.round(n));
}

export function formatRupiah(n) {
  if (n == null || Number.isNaN(n)) return '–';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}Rp ${nf2.format(abs / 1e9)} miliar`;
  if (abs >= 1e6) return `${sign}Rp ${nf1.format(abs / 1e6)} juta`;
  return `${sign}Rp ${nfInt.format(Math.round(abs))}`;
}

export function formatRupiahFull(n) {
  if (n == null || Number.isNaN(n)) return '–';
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp ${nfInt.format(Math.round(Math.abs(n)))}`;
}

export function splitRupiah(n) {
  if (n == null || Number.isNaN(n)) return { prefix: '', num: '–', unit: '' };
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e9) return { prefix: `${sign}Rp`, num: nf2.format(abs / 1e9), unit: 'miliar' };
  if (abs >= 1e6) return { prefix: `${sign}Rp`, num: nf1.format(abs / 1e6), unit: 'juta' };
  return { prefix: `${sign}Rp`, num: nfInt.format(Math.round(abs)), unit: '' };
}

export function formatUnit(n) {
  if (n == null || Number.isNaN(n)) return '–';
  const abs = Math.abs(n);
  if (abs >= 1e6) return `${nf2.format(abs / 1e6)} juta unit`;
  if (abs >= 1e3) return `${nf1.format(abs / 1e3)} ribu unit`;
  return `${nfInt.format(Math.round(abs))} unit`;
}

export function splitUnit(n) {
  if (n == null || Number.isNaN(n)) return { prefix: '', num: '–', unit: '' };
  const abs = Math.abs(n);
  if (abs >= 1e6) return { prefix: '', num: nf2.format(abs / 1e6), unit: 'juta unit' };
  if (abs >= 1e3) return { prefix: '', num: nf1.format(abs / 1e3), unit: 'ribu unit' };
  return { prefix: '', num: nfInt.format(Math.round(abs)), unit: 'unit' };
}

export function formatPercent(val, decimals = 2) {
  if (val == null || Number.isNaN(val)) return '–';
  const fmt = decimals === 1 ? nf1 : nf2;
  return `${fmt.format(val)}%`;
}

export function formatDecimal(val, decimals = 2) {
  if (val == null || Number.isNaN(val)) return '–';
  return (decimals === 1 ? nf1 : nf2).format(val);
}

export function formatDelta(pct) {
  if (pct == null || Number.isNaN(pct)) return { text: '–', cls: '' };
  const arrow = pct >= 0 ? '▲' : '▼';
  const cls = pct >= 0 ? 'is-up' : 'is-down';
  return { text: `${arrow} ${nf1.format(Math.abs(pct))}% dari bulan lalu`, cls };
}

export function metricLabel(metric) {
  const map = {
    penjualan: 'Penjualan',
    laba_kotor: 'Laba kotor',
    laba_bersih: 'Laba bersih',
    unit: 'Unit terjual',
  };
  return map[metric] || 'Penjualan';
}

export function groupLabel(group) {
  const map = {
    jenis: 'Jenis',
    produk: 'Produk',
    cabang: 'Cabang',
    kota: 'Kota',
  };
  return map[group] || 'Jenis';
}

export function formatMetricValue(metric, val) {
  return metric === 'unit' ? formatUnit(val) : formatRupiah(val);
}

export function formatAxisRupiah(val) {
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e9) return `Rp ${nf1.format(val / 1e9)} M`;
  if (abs >= 1e6) return `Rp ${nfInt.format(Math.round(val / 1e6))} jt`;
  return `Rp ${nfInt.format(Math.round(val))}`;
}

export function formatAxisUnit(val) {
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e6) return `${nf1.format(val / 1e6)} jt`;
  if (abs >= 1e3) return `${nfInt.format(Math.round(val / 1e3))} rb`;
  return nfInt.format(Math.round(val));
}
