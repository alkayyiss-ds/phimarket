import { formatDecimal, formatMetricValue, formatPercent, metricLabel, MONTHS_ID } from './format.js';

export function rp100Insight(totals) {
  if (!totals || totals.penjualan <= 0) return 'Komposisi dari Rp100 penjualan';
  const labaPer100 = (totals.laba_bersih / totals.penjualan) * 100;
  return `Dari Rp100 penjualan, hanya Rp${formatDecimal(labaPer100, 2)} jadi laba bersih`;
}

export function trendInsight(monthly, selectedMonths) {
  const active = monthly.filter((m) => m.penjualan > 0 && (selectedMonths.length === 0 || selectedMonths.includes(m.bulan)));
  if (active.length < 2) return 'Penjualan dan HPP per bulan';
  const last = active[active.length - 1];
  const prev = active[active.length - 2];
  if (!prev || prev.penjualan === 0) return 'Penjualan dan HPP per bulan';
  const diff = ((last.penjualan - prev.penjualan) / prev.penjualan) * 100;
  const dir = diff >= 0 ? 'naik' : 'turun';
  return `Penjualan ${MONTHS_ID[last.bulan - 1]} ${dir} ${formatPercent(Math.abs(diff), 1)} dibanding bulan lalu`;
}

export function rankingInsight(metric, items) {
  if (!items || items.length === 0) return `${metricLabel(metric)} per kelompok`;
  const total = items.reduce((s, x) => s + x[metric], 0);
  const top = items[0];
  const share = total > 0 ? (top[metric] / total) * 100 : 0;
  return `${metricLabel(metric)} tertinggi: ${top.label} (${formatMetricValue(metric, top[metric])}, ${formatPercent(share, 1)} dari total)`;
}

export function compInsight(jenisItems) {
  if (!jenisItems || jenisItems.length === 0) return 'Komposisi Jenis berdasarkan unit terjual';
  const totalUnit = jenisItems.reduce((s, x) => s + x.unit, 0);
  const top = [...jenisItems].sort((a, b) => b.unit - a.unit)[0];
  const share = totalUnit > 0 ? (top.unit / totalUnit) * 100 : 0;
  return `${top.label} menyumbang ${formatPercent(share, 1)} dari unit terjual`;
}

export function branchCostInsight(totals) {
  if (!totals || totals.laba_kotor <= 0) return 'Biaya cabang per bulan dan % terhadap penjualan';
  return `Biaya cabang menyerap ${formatPercent(totals.biaya_pct_lk, 1)} dari laba kotor`;
}
