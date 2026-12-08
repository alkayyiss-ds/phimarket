import { groupByDimension } from '../data.js';
import {
  formatAxisRupiah,
  formatMetricValue,
  formatPercent,
  formatRupiah,
  metricLabel,
  readToken,
} from '../format.js';
import { baseTooltipOptions, createChartPanel, mountChart, wrapLabel } from '../charts/chartHelpers.js';
import { renderRankingPanel } from '../charts/ranking.js';
import { renderHeatmapPanel } from '../charts/heatmap.js';

export function renderCabangPage(container, { db, data, state, actions }) {
  const branches = groupByDimension(data.filteredRows, 'cabang').sort(
    (a, b) => b[state.metrik] - a[state.metrik]
  );
  const cities = groupByDimension(data.filteredRows, 'kota').sort(
    (a, b) => b[state.metrik] - a[state.metrik]
  );

  const grid = document.createElement('div');
  grid.className = 'grid-12';

  grid.appendChild(
    renderRankingPanel({
      items: branches,
      metric: state.metrik,
      group: 'cabang',
      topLimit: state.topLimit,
      crossFilter: state.crossFilter,
      showControls: false,
      colClass: 'col-6',
      onToggleLimit: actions.toggleTopLimit,
      onCrossFilter: actions.toggleCrossFilter,
    })
  );

  // Wilayah (Kota & Provinsi) bar chart
  const totalCity = cities.reduce((s, c) => s + c[state.metrik], 0);
  const topCity = cities[0];
  grid.appendChild(
    createChartPanel({
      title: topCity
        ? `Wilayah ${topCity.label} (${topCity.extra}) memimpin dengan ${formatMetricValue(state.metrik, topCity[state.metrik])}`
        : `${metricLabel(state.metrik)} per kota dan provinsi`,
      subtitle: `${metricLabel(state.metrik)} per kota/provinsi`,
      colClass: 'col-6',
      tableHeaders: [
        { label: 'Kota' },
        { label: 'Provinsi' },
        { label: metricLabel(state.metrik), num: true },
      ],
      tableRows: cities.map((c) => [c.label, c.extra, formatMetricValue(state.metrik, c[state.metrik])]),
      onRenderChart(canvas) {
        const daun = readToken('--daun');
        const jeruk = readToken('--jeruk');
        const garis = readToken('--garis');
        const redup = readToken('--teks-redup');
        const font = readToken('--font');

        mountChart(canvas, {
          type: 'bar',
          data: {
            labels: cities.map((c) => wrapLabel(`${c.label} (${c.extra})`, 18)),
            datasets: [
              {
                label: metricLabel(state.metrik),
                data: cities.map((c) => c[state.metrik]),
                backgroundColor: cities.map((_, i) => (i === 0 ? jeruk : daun)),
                borderRadius: 4,
                barThickness: 36,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                ...baseTooltipOptions((ctx) =>
                  totalCity > 0 ? (ctx.parsed.y / totalCity) * 100 : 0
                ),
                callbacks: {
                  label(ctx) {
                    return `${metricLabel(state.metrik)}: ${formatMetricValue(state.metrik, ctx.parsed.y)}`;
                  },
                },
              },
            },
            scales: {
              x: { grid: { display: false }, ticks: { color: redup, font: { family: font, size: 12 } } },
              y: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: garis },
                ticks: {
                  color: redup,
                  font: { family: font, size: 12 },
                  callback: (v) => formatAxisRupiah(v),
                },
              },
            },
          },
        });
      },
    })
  );

  // Heatmap cabang x bulan
  grid.appendChild(renderHeatmapPanel(data.filteredRows, state.metrik, db.branches, 'col-12'));

  // Biaya % penjualan per cabang
  const byBiayaPct = [...branches].sort((a, b) => b.biaya_pct - a.biaya_pct);
  grid.appendChild(
    createChartPanel({
      title: byBiayaPct.length
        ? `Rasio biaya cabang tertinggi di ${byBiayaPct[0].label.replace('PHI Mini Market - ', '')} (${formatPercent(byBiayaPct[0].biaya_pct, 2)})`
        : 'Biaya % penjualan per cabang',
      subtitle: 'Perbandingan biaya cabang terhadap penjualan (%) per cabang',
      colClass: 'col-6',
      tableHeaders: [
        { label: 'Cabang' },
        { label: 'Biaya cabang', num: true },
        { label: '% Penjualan', num: true },
      ],
      tableRows: byBiayaPct.map((b) => [
        b.label,
        formatRupiah(b.biaya),
        formatPercent(b.biaya_pct, 2),
      ]),
      onRenderChart(canvas) {
        const jeruk = readToken('--jeruk');
        const garis = readToken('--garis');
        const redup = readToken('--teks-redup');
        const font = readToken('--font');

        mountChart(canvas, {
          type: 'bar',
          data: {
            labels: byBiayaPct.map((b) => b.label.replace('PHI Mini Market - ', '')),
            datasets: [
              {
                label: 'Biaya % penjualan',
                data: byBiayaPct.map((b) => b.biaya_pct),
                backgroundColor: jeruk,
                borderRadius: 4,
                barThickness: 32,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                ...baseTooltipOptions(),
                callbacks: {
                  label(ctx) {
                    const b = byBiayaPct[ctx.dataIndex];
                    return `Biaya: ${formatPercent(b.biaya_pct, 2)} (${formatRupiah(b.biaya)})`;
                  },
                },
              },
            },
            scales: {
              x: { grid: { display: false }, ticks: { color: redup, font: { family: font, size: 12 } } },
              y: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: garis },
                ticks: {
                  color: redup,
                  font: { family: font, size: 12 },
                  callback: (v) => formatPercent(v, 1),
                },
              },
            },
          },
        });
      },
    })
  );

  // Pola harian (harian_total.csv)
  const dailyFiltered = db.daily.filter(
    (d) => state.bulan.length === 0 || state.bulan.includes(d.bulan)
  );
  const avgDaily =
    dailyFiltered.length > 0
      ? dailyFiltered.reduce((s, d) => s + d.penjualan, 0) / dailyFiltered.length
      : 0;
  const peakDay = dailyFiltered.reduce(
    (best, d) => (d.penjualan > best.penjualan ? d : best),
    { tanggal: '-', penjualan: 0 }
  );

  grid.appendChild(
    createChartPanel({
      title: `Rata-rata penjualan harian ${formatRupiah(avgDaily)} (puncak ${peakDay.tanggal})`,
      subtitle: 'Pola penjualan harian total seluruh cabang (dari harian_total.csv)',
      colClass: 'col-6',
      tableHeaders: [
        { label: 'Tanggal' },
        { label: 'Penjualan', num: true },
        { label: 'Laba bersih', num: true },
      ],
      tableRows: dailyFiltered.slice(-15).map((d) => [
        d.tanggal,
        formatRupiah(d.penjualan),
        formatRupiah(d.laba_bersih),
      ]),
      onRenderChart(canvas) {
        const daun = readToken('--daun');
        const garis = readToken('--garis');
        const redup = readToken('--teks-redup');
        const font = readToken('--font');

        mountChart(canvas, {
          type: 'line',
          data: {
            labels: dailyFiltered.map((d) => d.tanggal),
            datasets: [
              {
                label: 'Penjualan harian',
                data: dailyFiltered.map((d) => d.penjualan),
                borderColor: daun,
                borderWidth: 1.5,
                pointRadius: 0,
                tension: 0.15,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                ...baseTooltipOptions(),
                callbacks: {
                  label: (ctx) => `Penjualan: ${formatRupiah(ctx.parsed.y)}`,
                },
              },
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: { color: redup, font: { family: font, size: 10 }, maxTicksLimit: 8 },
              },
              y: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: garis },
                ticks: {
                  color: redup,
                  font: { family: font, size: 11 },
                  callback: (v) => formatAxisRupiah(v),
                },
              },
            },
          },
        });
      },
    })
  );

  container.appendChild(grid);
}
