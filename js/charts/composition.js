import { formatPercent, formatRupiah, formatUnit, readToken } from '../format.js';
import { compInsight } from '../insight.js';
import { baseTooltipOptions, createChartPanel, getJenisColor, mountChart, withAlpha } from './chartHelpers.js';

export function renderCompositionPanel({ byJenis, crossFilter, colClass = 'col-4', mint = true, onCrossFilter }) {
  const totalUnit = byJenis.reduce((s, x) => s + x.unit, 0);
  const totalPenj = byJenis.reduce((s, x) => s + x.penjualan, 0);

  const panel = createChartPanel({
    title: compInsight(byJenis),
    subtitle: 'Porsi unit terjual dan penjualan menurut Jenis produk',
    colClass,
    tableHeaders: [
      { label: 'Jenis' },
      { label: 'Unit terjual', num: true },
      { label: 'Porsi unit', num: true },
      { label: 'Penjualan', num: true },
    ],
    tableRows: byJenis.map((j) => [
      j.label,
      formatUnit(j.unit),
      formatPercent(totalUnit > 0 ? (j.unit / totalUnit) * 100 : 0, 1),
      formatRupiah(j.penjualan),
    ]),
    onRenderChart(canvas) {
      const colors = byJenis.map((j) => {
        const base = getJenisColor(j.key);
        if (crossFilter && crossFilter.dim === 'jenis' && crossFilter.value !== j.key) {
          return withAlpha(base, 0.35);
        }
        return base;
      });

      mountChart(canvas, {
        type: 'pie',
        data: {
          labels: byJenis.map((j) => j.label),
          datasets: [
            {
              data: byJenis.map((j) => j.unit),
              backgroundColor: colors,
              borderColor: readToken('--putih'),
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick(_evt, elements) {
            if (!elements.length || !onCrossFilter) return;
            const item = byJenis[elements[0].index];
            onCrossFilter({ dim: 'jenis', value: item.key, label: item.label });
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              ...baseTooltipOptions((ctx) =>
                totalUnit > 0 ? (ctx.parsed / totalUnit) * 100 : 0
              ),
              callbacks: {
                label(ctx) {
                  const j = byJenis[ctx.dataIndex];
                  const pPenj = totalPenj > 0 ? (j.penjualan / totalPenj) * 100 : 0;
                  return `${formatUnit(j.unit)} · ${formatRupiah(j.penjualan)} (${formatPercent(pPenj, 1)})`;
                },
              },
            },
          },
        },
      });
    },
  });

  if (mint) {
    panel.classList.add('panel--mint');
  }

  // Stacked "Product Statistic" layout: Pie chart on top, category rows below
  const chartWrap = panel.querySelector('.chart-wrap');
  const compLayout = document.createElement('div');
  compLayout.className = 'comp-layout';

  const legend = document.createElement('div');
  legend.className = 'comp-legend';

  byJenis.forEach((j) => {
    const pctUnit = totalUnit > 0 ? (j.unit / totalUnit) * 100 : 0;
    const pctPenj = totalPenj > 0 ? (j.penjualan / totalPenj) * 100 : 0;
    const isDimmed = crossFilter && crossFilter.dim === 'jenis' && crossFilter.value !== j.key;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `comp-legend__item ${isDimmed ? 'is-dimmed' : ''}`;
    btn.addEventListener('click', () => {
      if (onCrossFilter) onCrossFilter({ dim: 'jenis', value: j.key, label: j.label });
    });

    const left = document.createElement('div');
    left.className = 'comp-legend__left';
    const dot = document.createElement('span');
    dot.className = 'comp-legend__dot';
    dot.style.background = getJenisColor(j.key);
    const nameEl = document.createElement('span');
    nameEl.className = 'comp-legend__name';
    nameEl.textContent = j.label;
    left.append(dot, nameEl);

    const right = document.createElement('div');
    right.className = 'comp-legend__right';
    const valEl = document.createElement('span');
    valEl.className = 'comp-legend__val';
    valEl.textContent = formatRupiah(j.penjualan);
    const pillEl = document.createElement('span');
    pillEl.className = 'comp-legend__pill';
    pillEl.textContent = formatPercent(pctUnit, 1);
    pillEl.title = `${formatPercent(pctPenj, 1)} dari penjualan`;
    right.append(valEl, pillEl);

    btn.append(left, right);
    legend.appendChild(btn);
  });

  chartWrap.style.height = '190px';
  chartWrap.style.width = '190px';
  chartWrap.parentNode.insertBefore(compLayout, chartWrap);
  compLayout.append(chartWrap, legend);

  return panel;
}
