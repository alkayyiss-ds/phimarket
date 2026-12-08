import {
  formatAxisRupiah,
  formatPercent,
  formatRupiah,
  formatUnit,
  readToken,
} from '../format.js';
import { baseTooltipOptions, createChartPanel, getJenisColor, mountChart, withAlpha } from './chartHelpers.js';

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

export function renderScatterPanel(products, colClass = 'col-6') {
  const maxUnit = Math.max(...products.map((p) => p.unit), 1);
  const totalPenj = products.reduce((s, p) => s + p.penjualan, 0);
  const medX = median(products.map((p) => p.penjualan));
  const medY = median(products.map((p) => p.net_margin));

  const top5Keys = new Set(
    [...products]
      .sort((a, b) => b.penjualan - a.penjualan)
      .slice(0, 5)
      .map((p) => p.key)
  );

  const byJenis = new Map();
  products.forEach((p) => {
    const j = p.extra || 'Lainnya';
    if (!byJenis.has(j)) byJenis.set(j, []);
    byJenis.get(j).push(p);
  });

  const guidePlugin = {
    id: 'medianGuides',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea) return;
      const xPos = scales.x.getPixelForValue(medX);
      const yPos = scales.y.getPixelForValue(medY);
      const redup = readToken('--teks-redup');
      const font = readToken('--font');

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = redup;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xPos, chartArea.top);
      ctx.lineTo(xPos, chartArea.bottom);
      ctx.moveTo(chartArea.left, yPos);
      ctx.lineTo(chartArea.right, yPos);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label top 5 bubbles
      ctx.font = `500 11px ${font}`;
      ctx.fillStyle = readToken('--teks');
      ctx.textBaseline = 'bottom';
      chart.data.datasets.forEach((ds, dsIdx) => {
        const meta = chart.getDatasetMeta(dsIdx);
        meta.data.forEach((el, i) => {
          const raw = ds.data[i];
          if (top5Keys.has(raw.key)) {
            ctx.textAlign = el.x > chartArea.right - 90 ? 'right' : 'left';
            const dx = el.x > chartArea.right - 90 ? -6 : 6;
            ctx.fillText(raw.label, el.x + dx, el.y - 4);
          }
        });
      });
      ctx.restore();
    },
  };

  const highMarginCount = products.filter((p) => p.penjualan >= medX && p.net_margin >= medY).length;

  return createChartPanel({
    title: `${highMarginCount} produk berada di kuadran penjualan dan margin bersih di atas median`,
    subtitle: 'Penjualan (X) vs Margin bersih % (Y), ukuran gelembung = unit terjual',
    colClass,
    tall: true,
    tableHeaders: [
      { label: 'Produk' },
      { label: 'Jenis' },
      { label: 'Penjualan', num: true },
      { label: 'Margin bersih', num: true },
      { label: 'Unit terjual', num: true },
    ],
    tableRows: [...products]
      .sort((a, b) => b.penjualan - a.penjualan)
      .map((p) => [
        p.label,
        p.extra,
        formatRupiah(p.penjualan),
        formatPercent(p.net_margin, 2),
        formatUnit(p.unit),
      ]),
    onRenderChart(canvas) {
      const garis = readToken('--garis');
      const redup = readToken('--teks-redup');
      const font = readToken('--font');

      const datasets = [...byJenis.entries()].map(([jenis, list]) => {
        const c = getJenisColor(jenis);
        return {
          label: jenis,
          backgroundColor: withAlpha(c, 0.72),
          borderColor: c,
          borderWidth: 1.5,
          data: list.map((p) => ({
            x: p.penjualan,
            y: p.net_margin,
            r: Math.max(5, Math.sqrt(p.unit / maxUnit) * 22),
            key: p.key,
            label: p.label,
            unit: p.unit,
          })),
        };
      });

      mountChart(canvas, {
        type: 'bubble',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              align: 'start',
              labels: { color: redup, font: { family: font, size: 12 } },
            },
            tooltip: {
              ...baseTooltipOptions((ctx) =>
                totalPenj > 0 ? (ctx.raw.x / totalPenj) * 100 : 0
              ),
              callbacks: {
                title(items) {
                  return items[0].raw.label;
                },
                label(ctx) {
                  const d = ctx.raw;
                  return [
                    `Penjualan: ${formatRupiah(d.x)}`,
                    `Margin bersih: ${formatPercent(d.y, 2)}`,
                    `Unit terjual: ${formatUnit(d.unit)}`,
                  ];
                },
              },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              title: { display: true, text: 'Penjualan (Rp)', color: redup, font: { family: font, size: 11 } },
              grid: { color: garis },
              ticks: {
                color: redup,
                font: { family: font, size: 11 },
                callback: (v) => formatAxisRupiah(v),
              },
            },
            y: {
              title: { display: true, text: 'Margin bersih (%)', color: redup, font: { family: font, size: 11 } },
              grid: { color: garis },
              ticks: {
                color: redup,
                font: { family: font, size: 11 },
                callback: (v) => formatPercent(v, 1),
              },
            },
          },
        },
        plugins: [guidePlugin],
      });
    },
  });
}
