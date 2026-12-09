import { formatPercent, readToken } from '../format.js';

const chartInstances = new Map();

export function mountChart(canvas, config) {
  const existing = chartInstances.get(canvas);
  if (existing) {
    existing.destroy();
  }
  const chart = new window.Chart(canvas, config);
  chartInstances.set(canvas, chart);
  return chart;
}

export function wrapLabel(str, maxLen = 20) {
  if (!str || str.length <= maxLen) return str;
  const words = str.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxLen) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 2);
}

export function getJenisColor(jenis) {
  if (jenis === 'Buah') return readToken('--hutan');
  if (jenis === 'Makanan & Minuman') return readToken('--daun');
  return readToken('--biru-makanan');
}

export function withAlpha(hexOrRgb, alpha) {
  if (hexOrRgb.startsWith('#') && hexOrRgb.length === 7) {
    const r = parseInt(hexOrRgb.slice(1, 3), 16);
    const g = parseInt(hexOrRgb.slice(3, 5), 16);
    const b = parseInt(hexOrRgb.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hexOrRgb;
}

export function baseTooltipOptions(getShareFn) {
  return {
    backgroundColor: readToken('--hutan'),
    titleColor: readToken('--putih'),
    bodyColor: readToken('--putih'),
    cornerRadius: 6,
    padding: 10,
    titleFont: { family: readToken('--font'), size: 12, weight: '600' },
    bodyFont: { family: readToken('--font'), size: 12, weight: '400' },
    displayColors: true,
    callbacks: {
      afterLabel(ctx) {
        if (!getShareFn) return '';
        const share = getShareFn(ctx);
        return share != null ? `${formatPercent(share, 1)} dari total` : '';
      },
    },
  };
}

export function createChartPanel({
  title,
  subtitle,
  colClass = 'col-12',
  tall = false,
  extraControlsEl = null,
  tableHeaders = [],
  tableRows = [],
  onRenderChart,
}) {
  const section = document.createElement('section');
  section.className = `panel ${colClass}`;

  const head = document.createElement('div');
  head.className = 'panel__head';

  const titleWrap = document.createElement('div');
  const h2 = document.createElement('h2');
  h2.className = 'panel__title';
  h2.textContent = title;
  const sub = document.createElement('p');
  sub.className = 'panel__sub';
  sub.textContent = subtitle;
  titleWrap.append(h2, sub);

  const actions = document.createElement('div');
  actions.className = 'panel__actions';
  if (extraControlsEl) actions.appendChild(extraControlsEl);

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'btn-ghost panel__toggle-table';
  toggleBtn.textContent = 'Lihat tabel data';
  actions.appendChild(toggleBtn);

  head.append(titleWrap, actions);
  section.appendChild(head);

  const chartWrap = document.createElement('div');
  chartWrap.className = tall ? 'chart-wrap chart-wrap--tall' : 'chart-wrap';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', title);
  chartWrap.appendChild(canvas);

  // Accessible data table (visually hidden until toggled)
  const tableWrap = document.createElement('div');
  tableWrap.className = 'table-scroll visually-hidden';
  const table = document.createElement('table');
  table.className = 'data-table';
  const thead = document.createElement('thead');
  const headTr = document.createElement('tr');
  tableHeaders.forEach((h, i) => {
    const th = document.createElement('th');
    th.textContent = h.label;
    if (h.num || i > 0) th.className = 'num';
    headTr.appendChild(th);
  });
  thead.appendChild(headTr);

  const tbody = document.createElement('tbody');
  tableRows.forEach((r) => {
    const tr = document.createElement('tr');
    r.forEach((cell, i) => {
      const td = document.createElement('td');
      td.textContent = cell;
      if (tableHeaders[i]?.num || i > 0) td.className = 'num';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  let showTable = false;
  toggleBtn.addEventListener('click', () => {
    showTable = !showTable;
    if (showTable) {
      chartWrap.classList.add('visually-hidden');
      tableWrap.classList.remove('visually-hidden');
      toggleBtn.textContent = 'Lihat grafik';
    } else {
      chartWrap.classList.remove('visually-hidden');
      tableWrap.classList.add('visually-hidden');
      toggleBtn.textContent = 'Lihat tabel data';
    }
  });

  section.append(chartWrap, tableWrap);
  queueMicrotask(() => {
    if (onRenderChart) onRenderChart(canvas);
  });

  return section;
}
