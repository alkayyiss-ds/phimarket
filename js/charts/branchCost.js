import { formatAxisRupiah, formatPercent, formatRupiah, MONTHS_ID, readToken } from '../format.js';
import { branchCostInsight } from '../insight.js';
import { baseTooltipOptions, createChartPanel, mountChart } from './chartHelpers.js';

export function renderBranchCostPanel(monthly, totals, selectedMonths, colClass = 'col-12') {
  const active = monthly.filter(
    (m) => m.penjualan > 0 && (selectedMonths.length === 0 || selectedMonths.includes(m.bulan))
  );
  const totalBiaya = active.reduce((s, m) => s + m.biaya, 0);

  return createChartPanel({
    title: branchCostInsight(totals),
    subtitle: 'Biaya cabang per bulan (juta Rupiah) dan persentase terhadap penjualan',
    colClass,
    tableHeaders: [
      { label: 'Bulan' },
      { label: 'Biaya cabang', num: true },
      { label: '% terhadap penjualan', num: true },
    ],
    tableRows: active.map((m) => [
      MONTHS_ID[m.bulan - 1],
      formatRupiah(m.biaya),
      formatPercent(m.biaya_pct, 2),
    ]),
    onRenderChart(canvas) {
      const daun = readToken('--daun');
      const hutan = readToken('--hutan');
      const garis = readToken('--garis');
      const redup = readToken('--teks-redup');
      const font = readToken('--font');

      mountChart(canvas, {
        type: 'bar',
        data: {
          labels: active.map((m) => MONTHS_ID[m.bulan - 1]),
          datasets: [
            {
              type: 'bar',
              label: 'Biaya cabang (Rp)',
              data: active.map((m) => m.biaya),
              backgroundColor: daun,
              borderRadius: 8,
              borderSkipped: false,
              barPercentage: 0.55,
              yAxisID: 'y',
              order: 2,
            },
            {
              type: 'line',
              label: '% terhadap penjualan',
              data: active.map((m) => m.biaya_pct),
              borderColor: hutan,
              backgroundColor: hutan,
              borderWidth: 2,
              tension: 0.2,
              pointRadius: 3,
              yAxisID: 'y1',
              order: 1,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              position: 'top',
              align: 'start',
              labels: { color: redup, font: { family: font, size: 12 } },
            },
            tooltip: {
              ...baseTooltipOptions((ctx) =>
                ctx.datasetIndex === 0 && totalBiaya > 0
                  ? (ctx.parsed.y / totalBiaya) * 100
                  : null
              ),
              callbacks: {
                label(ctx) {
                  if (ctx.datasetIndex === 0) return `Biaya cabang: ${formatRupiah(ctx.parsed.y)}`;
                  return `% terhadap penjualan: ${formatPercent(ctx.parsed.y, 2)}`;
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
              position: 'left',
              title: {
                display: true,
                text: 'Rupiah',
                color: redup,
                font: { family: font, size: 11 },
              },
              border: { display: false },
              grid: { color: garis },
              ticks: {
                color: redup,
                font: { family: font, size: 12 },
                callback: (v) => formatAxisRupiah(v),
              },
            },
            y1: {
              beginAtZero: true,
              position: 'right',
              title: {
                display: true,
                text: '% Penjualan',
                color: redup,
                font: { family: font, size: 11 },
              },
              grid: { display: false },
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
  });
}
