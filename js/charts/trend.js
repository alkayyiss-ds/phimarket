import {
  formatAxisRupiah,
  formatPercent,
  formatRupiah,
  MONTHS_ID,
  readToken,
} from '../format.js';
import { trendInsight } from '../insight.js';
import { baseTooltipOptions, createChartPanel, mountChart } from './chartHelpers.js';

export function renderTrendPanel(monthly, selectedMonths, colClass = 'col-5') {
  const active = monthly.filter(
    (m) => m.penjualan > 0 && (selectedMonths.length === 0 || selectedMonths.includes(m.bulan))
  );
  const labels = active.map((m) => MONTHS_ID[m.bulan - 1]);
  const totalPenjualan = active.reduce((s, m) => s + m.penjualan, 0);

  const lastValueLabelPlugin = {
    id: 'lastValueLabel',
    afterDatasetsDraw(chart) {
      const ds = chart.data.datasets[0];
      const meta = chart.getDatasetMeta(0);
      if (!meta.data.length) return;
      const pt = meta.data[meta.data.length - 1];
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = `600 11px ${readToken('--font')}`;
      ctx.fillStyle = readToken('--hutan');
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(formatRupiah(ds.data[ds.data.length - 1]), pt.x, pt.y - 6);
      ctx.restore();
    },
  };

  return createChartPanel({
    title: trendInsight(monthly, selectedMonths),
    subtitle: 'Penjualan vs HPP per bulan (area selisih = Laba kotor)',
    colClass,
    tableHeaders: [
      { label: 'Bulan' },
      { label: 'Penjualan', num: true },
      { label: 'HPP', num: true },
      { label: 'Laba kotor', num: true },
    ],
    tableRows: active.map((m) => [
      MONTHS_ID[m.bulan - 1],
      formatRupiah(m.penjualan),
      formatRupiah(m.hpp),
      formatRupiah(m.laba_kotor),
    ]),
    onRenderChart(canvas) {
      const daun = readToken('--daun');
      const hpp = readToken('--hpp');
      const area = readToken('--area-daun');
      const garis = readToken('--garis');
      const redup = readToken('--teks-redup');
      const font = readToken('--font');

      mountChart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Penjualan',
              data: active.map((m) => m.penjualan),
              borderColor: daun,
              borderWidth: 2.5,
              backgroundColor: area,
              fill: 1,
              tension: 0.25,
              pointRadius: 0,
              pointHoverRadius: 5,
              pointHoverBackgroundColor: daun,
            },
            {
              label: 'HPP',
              data: active.map((m) => m.hpp),
              borderColor: hpp,
              borderWidth: 2,
              fill: false,
              tension: 0.25,
              pointRadius: 0,
              pointHoverRadius: 4,
              pointHoverBackgroundColor: hpp,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          layout: { padding: { top: 20, right: 12 } },
          plugins: {
            legend: {
              position: 'top',
              align: 'start',
              labels: {
                boxWidth: 12,
                boxHeight: 3,
                color: redup,
                font: { family: font, size: 12 },
              },
            },
            tooltip: {
              ...baseTooltipOptions((ctx) =>
                totalPenjualan > 0 ? (ctx.parsed.y / totalPenjualan) * 100 : 0
              ),
              callbacks: {
                label(ctx) {
                  return `${ctx.dataset.label}: ${formatRupiah(ctx.parsed.y)}`;
                },
                afterBody(items) {
                  if (items.length >= 2) {
                    const lk = items[0].parsed.y - items[1].parsed.y;
                    return `Laba kotor: ${formatRupiah(lk)} (${formatPercent(
                      items[0].parsed.y > 0 ? (lk / items[0].parsed.y) * 100 : 0,
                      2
                    )})`;
                  }
                  return '';
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: redup, font: { family: font, size: 12 } },
            },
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
        plugins: [lastValueLabelPlugin],
      });
    },
  });
}
