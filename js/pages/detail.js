import { formatInt, formatRupiahFull, MONTHS_ID } from '../format.js';

const PAGE_SIZE = 25;

export function renderDetailPage(container, { data }) {
  const panel = document.createElement('section');
  panel.className = 'panel';

  let searchTerm = '';
  let sortKey = 'bulan';
  let sortAsc = true;
  let currentPage = 1;

  const head = document.createElement('div');
  head.className = 'panel__head';
  head.innerHTML = `<div><h2 class="panel__title">Detail transaksi bulanan per cabang dan produk</h2><p class="panel__sub">Menampilkan data teragregasi sesuai filter aktif</p></div>`;

  const toolbar = document.createElement('div');
  toolbar.className = 'table-toolbar';

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'search-input';
  searchInput.placeholder = 'Cari produk, jenis, atau cabang...';
  searchInput.setAttribute('aria-label', 'Cari produk, jenis, atau cabang');

  const csvBtn = document.createElement('button');
  csvBtn.type = 'button';
  csvBtn.className = 'btn-primary';
  csvBtn.textContent = 'Unduh CSV';

  toolbar.append(searchInput, csvBtn);

  const tableScroll = document.createElement('div');
  tableScroll.className = 'table-scroll';
  const table = document.createElement('table');
  table.className = 'data-table';
  tableScroll.appendChild(table);

  const pagRow = document.createElement('div');
  pagRow.className = 'pagination';

  panel.append(head, toolbar, tableScroll, pagRow);
  container.appendChild(panel);

  const cols = [
    { key: 'bulan', label: 'Bulan', num: false },
    { key: 'nama_cabang', label: 'Cabang', num: false },
    { key: 'nama_produk', label: 'Produk', num: false },
    { key: 'jenis', label: 'Jenis', num: false },
    { key: 'jumlah', label: 'Qty', num: true },
    { key: 'unit', label: 'Unit terjual', num: true },
    { key: 'penjualan', label: 'Penjualan', num: true },
    { key: 'hpp', label: 'HPP', num: true },
    { key: 'biaya', label: 'Biaya cabang', num: true },
    { key: 'laba_bersih', label: 'Laba bersih', num: true },
  ];

  function getFilteredSorted() {
    const q = searchTerm.trim().toLowerCase();
    const list = q
      ? data.filteredRows.filter(
          (r) =>
            r.nama_produk.toLowerCase().includes(q) ||
            r.nama_cabang.toLowerCase().includes(q) ||
            r.jenis.toLowerCase().includes(q)
        )
      : [...data.filteredRows];

    list.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'string') return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortAsc ? va - vb : vb - va;
    });
    return list;
  }

  function renderTable() {
    const rows = getFilteredSorted();
    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageRows = rows.slice(start, start + PAGE_SIZE);

    table.innerHTML = '';
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');
    cols.forEach((c) => {
      const th = document.createElement('th');
      if (c.num) th.className = 'num';
      const btn = document.createElement('button');
      btn.type = 'button';
      const arrow = sortKey === c.key ? (sortAsc ? ' ▲' : ' ▼') : '';
      btn.textContent = `${c.label}${arrow}`;
      btn.addEventListener('click', () => {
        if (sortKey === c.key) sortAsc = !sortAsc;
        else {
          sortKey = c.key;
          sortAsc = c.num ? false : true;
        }
        renderTable();
      });
      th.appendChild(btn);
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);

    const tbody = document.createElement('tbody');
    pageRows.forEach((r) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${MONTHS_ID[r.bulan - 1]} ${r.tahun}</td>
        <td>${r.nama_cabang.replace('PHI Mini Market - ', '')}</td>
        <td>${r.nama_produk}</td>
        <td>${r.jenis}</td>
        <td class="num">${formatInt(r.jumlah)}</td>
        <td class="num">${formatInt(r.unit)}</td>
        <td class="num">${formatRupiahFull(r.penjualan)}</td>
        <td class="num">${formatRupiahFull(r.hpp)}</td>
        <td class="num">${formatRupiahFull(r.biaya)}</td>
        <td class="num">${formatRupiahFull(r.laba_bersih)}</td>
      `;
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);

    pagRow.innerHTML = '';
    const info = document.createElement('span');
    info.textContent = `Menampilkan ${rows.length ? start + 1 : 0}–${Math.min(start + PAGE_SIZE, rows.length)} dari ${formatInt(rows.length)} baris`;

    const btns = document.createElement('div');
    btns.className = 'pagination__btns';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn-ghost';
    prevBtn.textContent = 'Sebelumnya';
    prevBtn.disabled = currentPage <= 1;
    prevBtn.addEventListener('click', () => {
      currentPage -= 1;
      renderTable();
    });

    const pageLbl = document.createElement('span');
    pageLbl.textContent = `Halaman ${currentPage} / ${totalPages}`;

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'btn-ghost';
    nextBtn.textContent = 'Berikutnya';
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.addEventListener('click', () => {
      currentPage += 1;
      renderTable();
    });

    btns.append(prevBtn, pageLbl, nextBtn);
    pagRow.append(info, btns);
  }

  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value;
    currentPage = 1;
    renderTable();
  });

  csvBtn.addEventListener('click', () => {
    const rows = getFilteredSorted();
    const header = ['tahun', 'bulan', 'kode_cabang', 'nama_cabang', 'kode_produk', 'nama_produk', 'jenis', 'jumlah', 'unit', 'penjualan', 'hpp', 'biaya', 'laba_kotor', 'laba_bersih'];
    const lines = [header.join(',')];
    rows.forEach((r) => {
      lines.push(
        [
          r.tahun,
          r.bulan,
          r.kode_cabang,
          `"${r.nama_cabang.replace(/"/g, '""')}"`,
          r.kode_produk,
          `"${r.nama_produk.replace(/"/g, '""')}"`,
          `"${r.jenis}"`,
          r.jumlah,
          r.unit,
          r.penjualan,
          r.hpp,
          r.biaya,
          r.laba_kotor,
          r.laba_bersih,
        ].join(',')
      );
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'phimarket_detail.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  renderTable();
}
