import {
  formatDelta,
  formatPercent,
  splitRupiah,
  splitUnit,
} from '../format.js';
import { renderSparkline } from '../charts/sparkline.js';
import { renderRp100Panel } from '../charts/rp100.js';
import { renderTrendPanel } from '../charts/trend.js';
import { renderRankingPanel } from '../charts/ranking.js';
import { renderCompositionPanel } from '../charts/composition.js';
import { renderBranchCostPanel } from '../charts/branchCost.js';

function renderKpiStrip(totals, deltas, monthly) {
  const strip = document.createElement('section');
  strip.className = 'kpi-strip';
  strip.setAttribute('aria-label', 'Ringkasan metrik utama');

  const penSplit = splitRupiah(totals.penjualan);
  const lkSplit = splitRupiah(totals.laba_kotor);
  const lbSplit = splitRupiah(totals.laba_bersih);
  const unitSplit = splitUnit(totals.unit);

  const cards = [
    {
      label: 'Penjualan',
      split: penSplit,
      delta: formatDelta(deltas.penjualan),
      spark: monthly.map((m) => m.penjualan),
    },
    {
      label: 'Laba kotor',
      split: lkSplit,
      delta: formatDelta(deltas.laba_kotor),
      spark: monthly.map((m) => m.laba_kotor),
    },
    {
      label: 'Laba bersih',
      split: lbSplit,
      delta: formatDelta(deltas.laba_bersih),
      spark: monthly.map((m) => m.laba_bersih),
    },
    {
      label: 'Margin bersih',
      split: { prefix: '', num: formatPercent(totals.net_margin, 2).replace('%', ''), unit: '%' },
      delta:
        deltas.net_margin == null
          ? { text: '–', cls: '' }
          : {
              text: `${deltas.net_margin >= 0 ? '▲' : '▼'} ${Math.abs(deltas.net_margin).toFixed(2).replace('.', ',')} poin`,
              cls: deltas.net_margin >= 0 ? 'is-up' : 'is-down',
            },
      sub: `Margin kotor ${formatPercent(totals.gross_margin, 1)}`,
      spark: monthly.map((m) => m.net_margin),
    },
    {
      label: 'Unit terjual',
      split: unitSplit,
      delta: formatDelta(deltas.unit),
      spark: monthly.map((m) => m.unit),
    },
  ];

  cards.forEach((c) => {
    const cell = document.createElement('div');
    cell.className = 'kpi-cell';

    const top = document.createElement('div');
    const lbl = document.createElement('div');
    lbl.className = 'kpi-cell__label';
    lbl.textContent = c.label;

    const val = document.createElement('div');
    val.className = 'kpi-cell__value';
    if (c.split.prefix) {
      const pre = document.createElement('span');
      pre.className = 'kpi-cell__unit';
      pre.textContent = c.split.prefix;
      val.appendChild(pre);
    }
    const numSpan = document.createElement('span');
    numSpan.textContent = c.split.num;
    val.appendChild(numSpan);
    if (c.split.unit) {
      const u = document.createElement('span');
      u.className = 'kpi-cell__unit';
      u.textContent = c.split.unit;
      val.appendChild(u);
    }
    top.append(lbl, val);

    const foot = document.createElement('div');
    foot.className = 'kpi-cell__foot';
    const meta = document.createElement('div');
    meta.className = 'kpi-cell__meta';
    const dEl = document.createElement('span');
    dEl.className = `kpi-delta ${c.delta.cls}`;
    dEl.textContent = c.delta.text;
    meta.appendChild(dEl);
    if (c.sub) {
      const sEl = document.createElement('span');
      sEl.className = 'kpi-sub';
      sEl.textContent = c.sub;
      meta.appendChild(sEl);
    }
    foot.append(meta, renderSparkline(c.spark));

    cell.append(top, foot);
    strip.appendChild(cell);
  });

  return strip;
}

export function renderRingkasanPage(container, { data, state, tooltipEl, actions }) {
  container.appendChild(renderKpiStrip(data.totals, data.deltas, data.monthly));

  const grid = document.createElement('div');
  grid.className = 'grid-12';

  grid.appendChild(renderRp100Panel(data.totals, tooltipEl));
  grid.appendChild(renderTrendPanel(data.monthly, state.bulan, 'col-5'));
  grid.appendChild(
    renderRankingPanel({
      items: data.ranking,
      metric: state.metrik,
      group: state.kelompok,
      topLimit: state.topLimit,
      crossFilter: state.crossFilter,
      showControls: true,
      colClass: 'col-7',
      onChangeMetric: actions.setMetric,
      onChangeGroup: actions.setGroup,
      onToggleLimit: actions.toggleTopLimit,
      onCrossFilter: actions.toggleCrossFilter,
    })
  );
  grid.appendChild(
    renderCompositionPanel({
      byJenis: data.byJenis,
      crossFilter: state.crossFilter,
      colClass: 'col-5',
      onCrossFilter: actions.toggleCrossFilter,
    })
  );
  grid.appendChild(renderBranchCostPanel(data.monthly, data.totals, state.bulan, 'col-12'));

  container.appendChild(grid);
}
