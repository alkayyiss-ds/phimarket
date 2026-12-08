import { groupByDimension } from '../data.js';
import { formatPercent, formatRupiah, formatUnit } from '../format.js';
import { renderRankingPanel } from '../charts/ranking.js';
import { renderScatterPanel } from '../charts/scatter.js';
import { renderParetoPanel } from '../charts/pareto.js';

export function renderProdukPage(container, { data, state, actions }) {
  const products = groupByDimension(data.filteredRows, 'produk').sort(
    (a, b) => b[state.metrik] - a[state.metrik]
  );

  const grid = document.createElement('div');
  grid.className = 'grid-12';

  grid.appendChild(
    renderRankingPanel({
      items: products,
      metric: state.metrik,
      group: 'produk',
      topLimit: state.topLimit,
      crossFilter: state.crossFilter,
      showControls: false,
      colClass: 'col-12',
      onToggleLimit: actions.toggleTopLimit,
      onCrossFilter: actions.toggleCrossFilter,
    })
  );

  grid.appendChild(renderScatterPanel(products, 'col-6'));
  grid.appendChild(renderParetoPanel(products, 'col-6'));

  // Sortable product table
  const tablePanel = document.createElement('section');
  tablePanel.className = 'panel col-12';
  const head = document.createElement('div');
  head.className = 'panel__head';
  head.innerHTML = `<div><h2 class="panel__title">Daftar lengkap performa ${products.length} produk</h2><p class="panel__sub">Klik judul kolom untuk mengurutkan</p></div>`;
  tablePanel.appendChild(head);

  const tableScroll = document.createElement('div');
  tableScroll.className = 'table-scroll';
  const table = document.createElement('table');
  table.className = 'data-table';

  let sortCol = 'penjualan';
  let sortAsc = false;

  const cols = [
    { key: 'label', label: 'Produk', num: false },
    { key: 'extra', label: 'Jenis', num: false },
    { key: 'unit', label: 'Unit terjual', num: true },
    { key: 'penjualan', label: 'Penjualan', num: true },
    { key: 'hpp', label: 'HPP', num: true },
    { key: 'biaya', label: 'Biaya cabang', num: true },
    { key: 'laba_bersih', label: 'Laba bersih', num: true },
    { key: 'net_margin', label: 'Margin bersih', num: true },
  ];

  const renderBody = () => {
    const sorted = [...products].sort((a, b) => {
      const va = a[sortCol];
      const vb = b[sortCol];
      if (typeof va === 'string') return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortAsc ? va - vb : vb - va;
    });

    table.innerHTML = '';
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');
    cols.forEach((c) => {
      const th = document.createElement('th');
      if (c.num) th.className = 'num';
      const btn = document.createElement('button');
      btn.type = 'button';
      const arrow = sortCol === c.key ? (sortAsc ? ' ▲' : ' ▼') : '';
      btn.textContent = `${c.label}${arrow}`;
      btn.addEventListener('click', () => {
        if (sortCol === c.key) sortAsc = !sortAsc;
        else {
          sortCol = c.key;
          sortAsc = false;
        }
        renderBody();
      });
      th.appendChild(btn);
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    const tbody = document.createElement('tbody');
    sorted.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.label}</td>
        <td>${p.extra}</td>
        <td class="num">${formatUnit(p.unit)}</td>
        <td class="num">${formatRupiah(p.penjualan)}</td>
        <td class="num">${formatRupiah(p.hpp)}</td>
        <td class="num">${formatRupiah(p.biaya)}</td>
        <td class="num">${formatRupiah(p.laba_bersih)}</td>
        <td class="num">${formatPercent(p.net_margin, 2)}</td>
      `;
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
  };

  renderBody();
  tableScroll.appendChild(table);
  tablePanel.appendChild(tableScroll);
  grid.appendChild(tablePanel);
  container.appendChild(grid);
}
