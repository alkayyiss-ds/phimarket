import { formatDecimal, formatPercent, formatRupiahFull } from '../format.js';
import { rp100Insight } from '../insight.js';

let hasAnimatedOnce = false;

export function renderRp100Panel(totals, tooltipEl) {
  const section = document.createElement('section');
  section.className = 'panel rp100-panel col-7';

  const pen = totals.penjualan;
  const hppPct = pen > 0 ? (totals.hpp / pen) * 100 : 0;
  const biayaPct = pen > 0 ? (totals.biaya / pen) * 100 : 0;
  const labaPct = pen > 0 ? 100 - hppPct - biayaPct : 0;

  // Ensure exact Rp100 sum to 2 decimals
  const hppRp = Math.round(hppPct * 100) / 100;
  const biayaRp = Math.round(biayaPct * 100) / 100;
  const labaRp = Math.round((100 - hppRp - biayaRp) * 100) / 100;

  const head = document.createElement('div');
  head.className = 'panel__head';
  const titleWrap = document.createElement('div');
  const h2 = document.createElement('h2');
  h2.className = 'panel__title';
  h2.textContent = rp100Insight(totals);
  const sub = document.createElement('p');
  sub.className = 'panel__sub';
  sub.textContent = 'Porsi setiap Rp100 penjualan: HPP, Biaya cabang, dan Laba bersih';
  titleWrap.append(h2, sub);
  head.appendChild(titleWrap);

  const barArea = document.createElement('div');
  barArea.className = 'rp100-bar-area';

  const bar = document.createElement('div');
  bar.className = hasAnimatedOnce ? 'rp100-bar' : 'rp100-bar is-animated';
  bar.setAttribute('role', 'img');
  bar.setAttribute(
    'aria-label',
    `Dari Rp100 penjualan: HPP Rp${formatDecimal(hppRp, 2)}, Biaya cabang Rp${formatDecimal(biayaRp, 2)}, Laba bersih Rp${formatDecimal(labaRp, 2)}`
  );
  hasAnimatedOnce = true;

  const segments = [
    {
      key: 'hpp',
      label: 'HPP',
      rp: hppRp,
      pct: hppPct,
      full: totals.hpp,
      cls: 'rp100-seg--hpp',
      dotVar: '--hpp',
    },
    {
      key: 'biaya',
      label: 'Biaya cabang',
      rp: biayaRp,
      pct: biayaPct,
      full: totals.biaya,
      cls: 'rp100-seg--biaya',
      dotVar: '--jeruk',
    },
    {
      key: 'laba',
      label: 'Laba bersih',
      rp: labaRp,
      pct: labaPct,
      full: totals.laba_bersih,
      cls: 'rp100-seg--laba',
      dotVar: '--hutan',
    },
  ];

  const narrowPointers = [];

  segments.forEach((seg) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rp100-seg ${seg.cls}`;
    btn.style.width = `${Math.max(seg.pct, 0.5)}%`;
    btn.setAttribute('aria-label', `${seg.label}: Rp${formatDecimal(seg.rp, 2)} (${formatPercent(seg.pct, 2)}, ${formatRupiahFull(seg.full)})`);

    if (seg.pct >= 6) {
      const span = document.createElement('span');
      span.className = 'rp100-seg__in';
      span.textContent = seg.pct >= 18 ? `Rp${formatDecimal(seg.rp, 1)} ${seg.label}` : `Rp${formatDecimal(seg.rp, 1)}`;
      btn.appendChild(span);
    } else {
      narrowPointers.push(seg);
    }

    const showTip = (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top;
      tooltipEl.innerHTML = `<div class="pm-tooltip__title">${seg.label}</div><div>${formatRupiahFull(seg.full)}</div><div>${formatPercent(seg.pct, 2)} dari penjualan</div>`;
      tooltipEl.style.left = `${Math.min(x + 12, window.innerWidth - 220)}px`;
      tooltipEl.style.top = `${Math.max(y - 60, 8)}px`;
      tooltipEl.classList.add('is-visible');
    };
    const hideTip = () => tooltipEl.classList.remove('is-visible');

    btn.addEventListener('mouseenter', showTip);
    btn.addEventListener('mousemove', showTip);
    btn.addEventListener('mouseleave', hideTip);
    btn.addEventListener('focus', showTip);
    btn.addEventListener('blur', hideTip);

    bar.appendChild(btn);
  });

  barArea.appendChild(bar);

  if (narrowPointers.length > 0) {
    const ptrRow = document.createElement('div');
    ptrRow.className = 'rp100-pointers';
    narrowPointers.forEach((seg) => {
      const item = document.createElement('span');
      item.className = 'rp100-pointer-item';
      const line = document.createElement('span');
      line.className = 'rp100-pointer-line';
      const txt = document.createElement('span');
      txt.textContent = `${seg.label}: Rp${formatDecimal(seg.rp, 2)}`;
      item.append(line, txt);
      ptrRow.appendChild(item);
    });
    barArea.appendChild(ptrRow);
  }

  const stats = document.createElement('div');
  stats.className = 'rp100-stats';
  segments.forEach((seg) => {
    const box = document.createElement('div');
    const lbl = document.createElement('div');
    lbl.className = 'rp100-stat__label';
    const dot = document.createElement('span');
    dot.className = 'rp100-dot';
    dot.style.background = `var(${seg.dotVar})`;
    lbl.append(dot, document.createTextNode(seg.label));

    const val = document.createElement('div');
    val.className = 'rp100-stat__val';
    val.textContent = `Rp${formatDecimal(seg.rp, 2)}`;

    const pct = document.createElement('div');
    pct.className = 'rp100-stat__pct';
    pct.textContent = `${formatPercent(seg.pct, 2)} · ${formatRupiahFull(seg.full)}`;

    box.append(lbl, val, pct);
    stats.appendChild(box);
  });

  section.append(head, barArea, stats);
  return section;
}
