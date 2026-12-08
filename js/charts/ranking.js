import {
  formatAxisRupiah,
  formatAxisUnit,
  formatMetricValue,
  formatPercent,
  groupLabel,
  metricLabel,
  readToken,
} from '../format.js';
import { rankingInsight } from '../insight.js';
import { baseTooltipOptions, createChartPanel, mountChart, withAlpha, wrapLabel } from './chartHelpers.js';

export function renderRankingPanel({
  items,
  metric,
  group,
  topLimit,
  crossFilter,
  showControls = true,
  colClass = 'col-7',
  onChangeMetric,
  onChangeGroup,
  onToggleLimit,
  onCrossFilter,
}) {
  const displayItems = items.slice(0, topLimit);
  const totalAll = items.reduce((s, x) => s + x[metric], 0);

  let controlsEl = null;
  if (items.length > 5 && onToggleLimit) {
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'btn-ghost';
    moreBtn.textContent = topLimit <= 5 ? 'Tampilkan 10' : 'Tampilkan 5';
    moreBtn.addEventListener('click', onToggleLimit);
    controlsEl = moreBtn;
  }

  const panel = createChartPanel({
    title: rankingInsight(metric, items),
    subtitle: `${metricLabel(metric)} per ${groupLabel(group)} (klik batang untuk menyaring seluruh halaman)`,
    colClass,
    extraControlsEl: controlsEl,
    tableHeaders: [
      { label: groupLabel(group) },
      { label: metricLabel(metric), num: true },
      { label: 'Porsi', num: true },
    ],
    tableRows: displayItems.map((it) => [
      it.label,
      formatMetricValue(metric, it[metric]),
      formatPercent(totalAll > 0 ? (it[metric] / totalAll) * 100 : 0, 1),
    ]),
    onRenderChart(canvas) {
      const daun = readToken('--daun');
      const jeruk = readToken('--jeruk');
      const garis = readToken('--garis');
      const redup = readToken('--teks-redup');
      const font = readToken('--font');

      const colors = displayItems.map((it, idx) => {
        const base = idx === 0 ? jeruk : daun;
        if (crossFilter && crossFilter.dim === group && crossFilter.value !== it.key) {
          return withAlpha(base, 0.35);
        }
        return base;
      });

      const barValuePlugin = {
        id: 'barValueEnd',
        afterDatasetsDraw(chart) {
          const meta = chart.getDatasetMeta(0);
          const ctx = chart.ctx;
          ctx.save();
          ctx.font = `500 11px ${font}`;
          ctx.fillStyle = redup;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          meta.data.forEach((bar, idx) => {
            const val = displayItems[idx][metric];
            ctx.fillText(formatMetricValue(metric, val), bar.x + 6, bar.y);
          });
          ctx.restore();
        },
      };

      mountChart(canvas, {
        type: 'bar',
        data: {
          labels: displayItems.map((it) => wrapLabel(it.label, 22)),
          datasets: [
            {
              label: metricLabel(metric),
              data: displayItems.map((it) => it[metric]),
              backgroundColor: colors,
              borderRadius: 4,
              barThickness: 22,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { right: 92 } },
          onClick(_evt, elements) {
            if (!elements.length || !onCrossFilter) return;
            const item = displayItems[elements[0].index];
            onCrossFilter({ dim: group, value: item.key, label: item.label });
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              ...baseTooltipOptions((ctx) =>
                totalAll > 0 ? (ctx.parsed.x / totalAll) * 100 : 0
              ),
              callbacks: {
                title(itemsTip) {
                  const idx = itemsTip[0].dataIndex;
                  return displayItems[idx].label;
                },
                label(ctx) {
                  return `${metricLabel(metric)}: ${formatMetricValue(metric, ctx.parsed.x)}`;
                },
              },
            },
          },
          scales: {
            x: {
              beginAtZero: true,
              border: { display: false },
              grid: { color: garis },
              ticks: {
                color: redup,
                font: { family: font, size: 11 },
                callback: (v) => (metric === 'unit' ? formatAxisUnit(v) : formatAxisRupiah(v)),
              },
            },
            y: {
              grid: { display: false },
              ticks: {
                color: readToken('--teks'),
                font: { family: font, size: 12 },
              },
            },
          },
        },
        plugins: [barValuePlugin],
      });
    },
  });

  if (showControls) {
    const segRow = document.createElement('div');
    segRow.className = 'segmented-row';

    const buildSegmented = (labelText, options, currentVal, onSelect) => {
      const grp = document.createElement('div');
      grp.className = 'segmented-group';
      const lbl = document.createElement('span');
      lbl.className = 'segmented-label';
      lbl.textContent = labelText;
      const box = document.createElement('div');
      box.className = 'segmented';
      box.setAttribute('role', 'radiogroup');
      box.setAttribute('aria-label', labelText);

      options.forEach(([val, text]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `segmented__btn ${currentVal === val ? 'is-active' : ''}`;
        btn.textContent = text;
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', currentVal === val ? 'true' : 'false');
        btn.addEventListener('click', () => onSelect(val));
        box.appendChild(btn);
      });

      grp.append(lbl, box);
      return grp;
    };

    const metricOpts = [
      ['penjualan', 'Penjualan'],
      ['laba_kotor', 'Laba kotor'],
      ['laba_bersih', 'Laba bersih'],
      ['unit', 'Unit terjual'],
    ];
    const groupOpts = [
      ['jenis', 'Jenis'],
      ['produk', 'Produk'],
      ['cabang', 'Cabang'],
      ['kota', 'Kota'],
    ];

    segRow.append(
      buildSegmented('Tampilkan', metricOpts, metric, onChangeMetric),
      buildSegmented('per', groupOpts, group, onChangeGroup)
    );

    const head = panel.querySelector('.panel__head');
    head.after(segRow);
  }

  return panel;
}
