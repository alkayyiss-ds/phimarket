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

const KPI_ICONS = {
  penjualan: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/></svg>`,
  laba_kotor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  laba_bersih: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
  margin_bersih: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>`,
  unit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
};

function renderKpiBento(totals, deltas, monthly) {
  const bento = document.createElement('section');
  bento.className = 'kpi-bento';
  bento.setAttribute('aria-label', 'Ringkasan metrik utama');

  const penSplit = splitRupiah(totals.penjualan);
  const lkSplit = splitRupiah(totals.laba_kotor);
  const lbSplit = splitRupiah(totals.laba_bersih);
  const unitSplit = splitUnit(totals.unit);

  const cards = [
    {
      key: 'penjualan',
      label: 'Total Penjualan',
      split: penSplit,
      delta: formatDelta(deltas.penjualan),
      sub: 'vs periode sebelumnya',
      spark: monthly.map((m) => m.penjualan),
      hero: true,
      span: 'kpi-card--span3',
    },
    {
      key: 'laba_kotor',
      label: 'Laba Kotor',
      split: lkSplit,
      delta: formatDelta(deltas.laba_kotor),
      sub: `Margin kotor ${formatPercent(totals.gross_margin, 1)}`,
      spark: monthly.map((m) => m.laba_kotor),
      hero: false,
      span: 'kpi-card--span3',
    },
    {
      key: 'laba_bersih',
      label: 'Laba Bersih',
      split: lbSplit,
      delta: formatDelta(deltas.laba_bersih),
      sub: 'Setelah biaya cabang',
      spark: monthly.map((m) => m.laba_bersih),
      hero: false,
      span: 'kpi-card--span2',
    },
    {
      key: 'margin_bersih',
      label: 'Margin Bersih',
      split: { prefix: '', num: formatPercent(totals.net_margin, 2).replace('%', ''), unit: '%' },
      delta:
        deltas.net_margin == null
          ? { text: '–', cls: '' }
          : {
              text: `${deltas.net_margin >= 0 ? '+' : '-'}${Math.abs(deltas.net_margin).toFixed(2).replace('.', ',')} pt`,
              cls: deltas.net_margin >= 0 ? 'is-up' : 'is-down',
            },
      sub: `Kotor ${formatPercent(totals.gross_margin, 1)}`,
      spark: monthly.map((m) => m.net_margin),
      hero: false,
      span: 'kpi-card--span2',
    },
    {
      key: 'unit',
      label: 'Unit Terjual',
      split: unitSplit,
      delta: formatDelta(deltas.unit),
      sub: 'Total volume produk',
      spark: monthly.map((m) => m.unit),
      hero: false,
      span: 'kpi-card--span2',
    },
  ];

  cards.forEach((c) => {
    const card = document.createElement('article');
    card.className = `kpi-card ${c.span}${c.hero ? ' kpi-card--hero' : ''}`;

    const top = document.createElement('div');
    top.className = 'kpi-card__top';

    const iconBox = document.createElement('div');
    iconBox.className = 'kpi-card__icon';
    iconBox.innerHTML = KPI_ICONS[c.key];

    const pill = document.createElement('span');
    pill.className = `kpi-pill ${c.delta.cls}`;
    pill.textContent = c.delta.text.replace(' dari bulan lalu', '');

    top.append(iconBox, pill);

    const body = document.createElement('div');
    body.className = 'kpi-card__body';

    const lbl = document.createElement('div');
    lbl.className = 'kpi-card__label';
    lbl.textContent = c.label;

    const val = document.createElement('div');
    val.className = 'kpi-card__value';
    if (c.split.prefix) {
      const pre = document.createElement('span');
      pre.className = 'kpi-card__unit';
      pre.textContent = c.split.prefix;
      val.appendChild(pre);
    }
    const numSpan = document.createElement('span');
    numSpan.textContent = c.split.num;
    val.appendChild(numSpan);
    if (c.split.unit) {
      const u = document.createElement('span');
      u.className = 'kpi-card__unit';
      u.textContent = c.split.unit;
      val.appendChild(u);
    }

    body.append(lbl, val);

    const foot = document.createElement('div');
    foot.className = 'kpi-card__foot';

    const subEl = document.createElement('span');
    subEl.className = 'kpi-sub';
    subEl.textContent = c.sub;

    foot.append(subEl, renderSparkline(c.spark, { hero: c.hero }));

    card.append(top, body, foot);
    bento.appendChild(card);
  });

  return bento;
}

export function renderRingkasanPage(container, { data, state, tooltipEl, actions }) {
  // Top Bento Row: 5 KPI Cards (left 8 cols) + Mint-Gradient Komposisi Jenis (right 4 cols)
  const topBento = document.createElement('div');
  topBento.className = 'bento-top';

  const kpiWrap = document.createElement('div');
  kpiWrap.className = 'bento-top__kpis';
  kpiWrap.appendChild(renderKpiBento(data.totals, data.deltas, data.monthly));

  const statWrap = document.createElement('div');
  statWrap.className = 'bento-top__stat';
  statWrap.appendChild(
    renderCompositionPanel({
      byJenis: data.byJenis,
      crossFilter: state.crossFilter,
      colClass: 'col-12',
      mint: true,
      onCrossFilter: actions.toggleCrossFilter,
    })
  );

  topBento.append(kpiWrap, statWrap);
  container.appendChild(topBento);

  // Lower Bento Grid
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
      colClass: 'col-6',
      onChangeMetric: actions.setMetric,
      onChangeGroup: actions.setGroup,
      onToggleLimit: actions.toggleTopLimit,
      onCrossFilter: actions.toggleCrossFilter,
    })
  );
  grid.appendChild(renderBranchCostPanel(data.monthly, data.totals, state.bulan, 'col-6'));

  container.appendChild(grid);
}
