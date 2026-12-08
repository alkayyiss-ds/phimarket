import { formatAxisRupiah, formatPercent, formatRupiah, readToken } from '../format.js';
import { baseTooltipOptions, createChartPanel, mountChart, wrapLabel } from './chartHelpers.js';

export function renderParetoPanel(products, colClass = 'col-6') {
  const sorted = [...products].sort((a, b) => b.penjualan - a.penjualan);
  const total = sorted.reduce((s, p) => s + p.penjualan, 0);
  let cum = 0;
  const rows = sorted.map((p) => {
    cum += p.penjualan;
    return { ...p, cumPct: total > 0 ? (cum / total) * 100 : 0 };
  });

  const count80 = rows.findIndex((r) => r.cumPct >= 80) + 1 || rows.length;
  const display = rows.slice(0, 15);

  const line80Plugin = {
    id: 'pareto80Line',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea || !scales.y1) return;
      const y80 = scales.y1.getPixelForValue(80);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = readToken('--jeruk');
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(chartArea.left, y80);
      ctx.lineTo(chartArea.right, y80);
      ctx.stroke();
      ctx.restore();
    },
  };

  return createChartPanel({
    title: `${count80} dari ${sorted.length} produk menyumbang 80% total penjualan`,
    subtitle: 'Pareto 80/20: Penjualan 15 produk teratas dan persentase kumulatif',
    colClass,
    tall: true,
    tableHeaders: [
      { label: 'Produk' },
      { label: 'Penjualan', num: true },
      { label: 'Kumulatif', num: true },
    ],
    tableRows: display.map((r) => [r.label, formatRupiah(r.penjualan), formatPercent(r.cumPct, 1)]),
    onRenderChart(canvas) {
      const daun = readToken('--daun');
      const hutan = readToken('--hutan');
      const garis = readToken('--garis');
      const redup = readToken('--teks-redup');
      const font = readToken('--font');

      mountChart(canvas, {
        type: 'bar',
        data: {
          labels: display.map((r) => wrapLabel(r.label, 14)),
          datasets: [
            {
              type: 'bar',
              label: 'Penjualan',
              data: display.map((r) => r.penjualan),
              backgroundColor: daun,
              borderRadius: 4,
              yAxisID: 'y',
              order: 2,
            },
            {
              type: 'line',
              label: 'Kumulatif (%)',
              data: display.map((r) => r.cumPct),
              borderColor: hutan,
              backgroundColor: hutan,
              borderWidth: 2,
              pointRadius: 2,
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
                ctx.datasetIndex === 0 && total > 0 ? (ctx.parsed.y / total) * 100 : null
              ),
              callbacks: {
                title(items) {
                  return display[items[0].dataIndex].label;
                },
                label(ctx) {
                  if (ctx.datasetIndex === 0) return `Penjualan: ${formatRupiah(ctx.parsed.y)}`;
                  return `Kumulatif: ${formatPercent(ctx.parsed.y, 1)}`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: redup, font: { family: font, size: 10 }, maxRotation: 35 },
            },
            y: {
              beginAtZero: true,
              position: 'left',
              border: { display: false },
              grid: { color: garis },
              ticks: {
                color: redup,
                font: { family: font, size: 11 },
                callback: (v) => formatAxisRupiah(v),
              },
            },
            y1: {
              beginAtZero: true,
              max: 100,
              position: 'right',
              grid: { display: false },
              ticks: {
                color: redup,
                font: { family: font, size: 11 },
                callback: (v) => `${v}%`,
              },
            },
          },
        },
        plugins: [line80Plugin],
      });
    },
  });
}
