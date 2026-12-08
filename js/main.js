import { computeDashboardData, loadAllData } from './data.js';
import { MONTHS_ID } from './format.js';
import {
  getDefaultState,
  loadSidebarCollapsed,
  parseHash,
  saveSidebarCollapsed,
  writeHash,
} from './state.js';
import { renderRingkasanPage } from './pages/ringkasan.js';
import { renderProdukPage } from './pages/produk.js';
import { renderCabangPage } from './pages/cabang.js';
import { renderDetailPage } from './pages/detail.js';

const PAGE_TITLES = {
  ringkasan: 'Ringkasan',
  produk: 'Produk dan jenis',
  cabang: 'Cabang dan wilayah',
  detail: 'Detail data',
};

let db = null;
let state = parseHash(2008);

const sidebarEl = document.getElementById('sidebar');
const backdropEl = document.getElementById('sidebarBackdrop');
const sidebarToggleBtn = document.getElementById('sidebarToggle');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const pageTitleEl = document.getElementById('pageTitle');
const pagePeriodEl = document.getElementById('pagePeriod');
const activeFiltersEl = document.getElementById('activeFilters');
const contentEl = document.getElementById('pageContent');
const tooltipEl = document.getElementById('pmTooltip');
const filtersContainer = document.getElementById('sidebarFilters');
const resetBtn = document.getElementById('resetFiltersBtn');

function applySidebarState() {
  const collapsed = loadSidebarCollapsed();
  sidebarEl.classList.toggle('is-collapsed', collapsed);
  sidebarToggleBtn.setAttribute('aria-expanded', String(!collapsed));
}

function closeMobileSidebar() {
  sidebarEl.classList.remove('is-mobile-open');
  backdropEl.classList.remove('is-visible');
}

function periodText(st) {
  const mText =
    st.bulan.length === 0 || st.bulan.length === 12
      ? 'Semua bulan'
      : [...st.bulan]
          .sort((a, b) => a - b)
          .map((m) => MONTHS_ID[m - 1])
          .join(', ');
  return `${st.tahun} · ${mText}`;
}

function renderNav() {
  document.querySelectorAll('.nav-item').forEach((el) => {
    const active = el.dataset.page === state.page;
    el.classList.toggle('is-active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function renderFilters() {
  if (!db) return;
  filtersContainer.innerHTML = '';

  // 1. Tahun
  const yrGrp = document.createElement('div');
  yrGrp.className = 'filter-group';
  yrGrp.innerHTML = '<span class="filter-label">Tahun</span>';
  const yrPills = document.createElement('div');
  yrPills.className = 'pill-grid';
  db.years.forEach((y) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-chip ${state.tahun === y ? 'is-active' : ''}`;
    btn.textContent = String(y);
    btn.addEventListener('click', () => {
      state.tahun = y;
      updateAndRender();
    });
    yrPills.appendChild(btn);
  });
  yrGrp.appendChild(yrPills);
  filtersContainer.appendChild(yrGrp);

  // 2. Bulan (multi-pilih)
  const blnGrp = document.createElement('div');
  blnGrp.className = 'filter-group';
  blnGrp.innerHTML = '<span class="filter-label">Bulan</span>';
  const blnPills = document.createElement('div');
  blnPills.className = 'pill-grid';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = `filter-chip ${state.bulan.length === 0 ? 'is-active' : ''}`;
  allBtn.textContent = 'Semua';
  allBtn.addEventListener('click', () => {
    state.bulan = [];
    updateAndRender();
  });
  blnPills.appendChild(allBtn);

  MONTHS_ID.forEach((mName, idx) => {
    const mNum = idx + 1;
    const isAct = state.bulan.includes(mNum);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-chip ${isAct ? 'is-active' : ''}`;
    btn.textContent = mName;
    btn.setAttribute('aria-pressed', String(isAct));
    btn.addEventListener('click', () => {
      if (isAct) {
        state.bulan = state.bulan.filter((x) => x !== mNum);
      } else {
        state.bulan = [...state.bulan, mNum];
      }
      if (state.bulan.length === 12) state.bulan = [];
      updateAndRender();
    });
    blnPills.appendChild(btn);
  });
  blnGrp.appendChild(blnPills);
  filtersContainer.appendChild(blnGrp);

  // 3. Provinsi -> Kota -> Cabang (bertingkat)
  const provMap = new Map();
  db.branches.forEach((b) => provMap.set(b.kode_propinsi, b.nama_propinsi));
  const kotaList = db.branches.filter((b) => !state.provinsi || b.kode_propinsi === state.provinsi);
  const kotaMap = new Map();
  kotaList.forEach((b) => kotaMap.set(b.kode_kota, b.nama_kota));
  const cabList = kotaList.filter((b) => !state.kota || b.kode_kota === state.kota);

  const makeSelect = (id, label, options, value, onChange) => {
    const grp = document.createElement('div');
    grp.className = 'filter-group';
    const lbl = document.createElement('label');
    lbl.className = 'filter-label';
    lbl.htmlFor = id;
    lbl.textContent = label;
    const sel = document.createElement('select');
    sel.id = id;
    sel.className = 'filter-select';

    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = `Semua ${label.toLowerCase()}`;
    sel.appendChild(defOpt);

    options.forEach(([val, txt]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = txt;
      if (val === value) opt.selected = true;
      sel.appendChild(opt);
    });

    sel.addEventListener('change', (e) => onChange(e.target.value));
    grp.append(lbl, sel);
    return grp;
  };

  filtersContainer.appendChild(
    makeSelect(
      'filterProvinsi',
      'Provinsi',
      [...provMap.entries()].sort((a, b) => a[1].localeCompare(b[1])),
      state.provinsi,
      (val) => {
        state.provinsi = val;
        state.kota = '';
        state.cabang = '';
        updateAndRender();
      }
    )
  );

  filtersContainer.appendChild(
    makeSelect(
      'filterKota',
      'Kota',
      [...kotaMap.entries()].sort((a, b) => a[1].localeCompare(b[1])),
      state.kota,
      (val) => {
        state.kota = val;
        state.cabang = '';
        updateAndRender();
      }
    )
  );

  filtersContainer.appendChild(
    makeSelect(
      'filterCabang',
      'Cabang',
      cabList.map((b) => [b.kode_cabang, b.nama_cabang.replace('PHI Mini Market - ', '')]),
      state.cabang,
      (val) => {
        state.cabang = val;
        updateAndRender();
      }
    )
  );

  // 4. Jenis (multi-pilih chip)
  const jenGrp = document.createElement('div');
  jenGrp.className = 'filter-group';
  jenGrp.innerHTML = '<span class="filter-label">Jenis</span>';
  const jenPills = document.createElement('div');
  jenPills.className = 'pill-grid';
  db.jenisList.forEach((j) => {
    const isAct = state.jenis.includes(j);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-chip ${isAct ? 'is-active' : ''}`;
    btn.textContent = j;
    btn.setAttribute('aria-pressed', String(isAct));
    btn.addEventListener('click', () => {
      state.jenis = isAct ? state.jenis.filter((x) => x !== j) : [...state.jenis, j];
      updateAndRender();
    });
    jenPills.appendChild(btn);
  });
  jenGrp.appendChild(jenPills);
  filtersContainer.appendChild(jenGrp);
}

function renderActiveChips() {
  activeFiltersEl.innerHTML = '';
  const chips = [];

  if (state.bulan.length > 0) {
    const lbl = [...state.bulan].sort((a, b) => a - b).map((m) => MONTHS_ID[m - 1]).join(', ');
    chips.push({
      text: `Bulan: ${lbl}`,
      onRemove: () => {
        state.bulan = [];
        updateAndRender();
      },
    });
  }
  if (state.provinsi) {
    const b = db.branches.find((x) => x.kode_propinsi === state.provinsi);
    chips.push({
      text: `Provinsi: ${b ? b.nama_propinsi : state.provinsi}`,
      onRemove: () => {
        state.provinsi = '';
        state.kota = '';
        state.cabang = '';
        updateAndRender();
      },
    });
  }
  if (state.kota) {
    const b = db.branches.find((x) => x.kode_kota === state.kota);
    chips.push({
      text: `Kota: ${b ? b.nama_kota : state.kota}`,
      onRemove: () => {
        state.kota = '';
        state.cabang = '';
        updateAndRender();
      },
    });
  }
  if (state.cabang) {
    const b = db.cabMap.get(state.cabang);
    chips.push({
      text: `Cabang: ${b ? b.nama_cabang.replace('PHI Mini Market - ', '') : state.cabang}`,
      onRemove: () => {
        state.cabang = '';
        updateAndRender();
      },
    });
  }
  if (state.jenis.length > 0) {
    chips.push({
      text: `Jenis: ${state.jenis.join(', ')}`,
      onRemove: () => {
        state.jenis = [];
        updateAndRender();
      },
    });
  }
  if (state.crossFilter) {
    chips.push({
      text: `Sorotan: ${state.crossFilter.label}`,
      onRemove: () => {
        state.crossFilter = null;
        updateAndRender();
      },
    });
  }

  if (chips.length === 0) {
    activeFiltersEl.style.display = 'none';
    return;
  }

  activeFiltersEl.style.display = 'flex';
  const wrap = document.createElement('div');
  wrap.className = 'active-filters__chips';
  chips.forEach((c) => {
    const pill = document.createElement('span');
    pill.className = 'active-chip';
    const txt = document.createElement('span');
    txt.textContent = c.text;
    const xBtn = document.createElement('button');
    xBtn.type = 'button';
    xBtn.className = 'active-chip__remove';
    xBtn.setAttribute('aria-label', `Hapus filter ${c.text}`);
    xBtn.textContent = '✕';
    xBtn.addEventListener('click', c.onRemove);
    pill.append(txt, xBtn);
    wrap.appendChild(pill);
  });

  const resetLink = document.createElement('button');
  resetLink.type = 'button';
  resetLink.className = 'link-btn';
  resetLink.textContent = 'Atur ulang filter';
  resetLink.addEventListener('click', resetAllFilters);

  activeFiltersEl.append(wrap, resetLink);
}

function resetAllFilters() {
  const currentPage = state.page;
  state = getDefaultState(db?.years[0] || 2008);
  state.page = currentPage;
  updateAndRender();
}

const actions = {
  setMetric(m) {
    state.metrik = m;
    updateAndRender();
  },
  setGroup(g) {
    state.kelompok = g;
    updateAndRender();
  },
  toggleTopLimit() {
    state.topLimit = state.topLimit <= 5 ? 10 : 5;
    updateAndRender();
  },
  toggleCrossFilter(cf) {
    if (
      state.crossFilter &&
      state.crossFilter.dim === cf.dim &&
      state.crossFilter.value === cf.value
    ) {
      state.crossFilter = null;
    } else {
      state.crossFilter = cf;
    }
    updateAndRender();
  },
};

function renderPage() {
  if (!db) return;
  renderNav();
  renderFilters();
  renderActiveChips();

  pageTitleEl.textContent = PAGE_TITLES[state.page] || 'Ringkasan';
  pagePeriodEl.textContent = periodText(state);

  const data = computeDashboardData(db, state);
  contentEl.innerHTML = '';

  if (data.filteredRows.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'state-box';
    empty.innerHTML = '<p class="state-box__title">Tidak ada data untuk filter ini.</p>';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'link-btn';
    btn.textContent = 'Atur ulang filter';
    btn.addEventListener('click', resetAllFilters);
    empty.appendChild(btn);
    contentEl.appendChild(empty);
    return;
  }

  const ctx = { db, data, state, tooltipEl, actions };
  if (state.page === 'ringkasan') renderRingkasanPage(contentEl, ctx);
  else if (state.page === 'produk') renderProdukPage(contentEl, ctx);
  else if (state.page === 'cabang') renderCabangPage(contentEl, ctx);
  else if (state.page === 'detail') renderDetailPage(contentEl, ctx);
}

function updateAndRender() {
  writeHash(state);
  renderPage();
}

// Event Listeners
sidebarToggleBtn.addEventListener('click', () => {
  if (window.innerWidth >= 768 && window.innerWidth <= 1279) {
    sidebarEl.classList.toggle('is-expanded-tablet');
  } else {
    const next = !sidebarEl.classList.contains('is-collapsed');
    sidebarEl.classList.toggle('is-collapsed', next);
    saveSidebarCollapsed(next);
    sidebarToggleBtn.setAttribute('aria-expanded', String(!next));
  }
});

mobileMenuBtn.addEventListener('click', () => {
  sidebarEl.classList.add('is-mobile-open');
  backdropEl.classList.add('is-visible');
});

backdropEl.addEventListener('click', closeMobileSidebar);
resetBtn.addEventListener('click', resetAllFilters);

document.querySelectorAll('.nav-item').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const nextPage = link.dataset.page;
    if (nextPage && nextPage !== state.page) {
      state.page = nextPage;
      updateAndRender();
      pageTitleEl.focus();
    }
    closeMobileSidebar();
  });
});

window.addEventListener('hashchange', () => {
  state = parseHash(db?.years[0] || 2008);
  renderPage();
});

async function init() {
  applySidebarState();
  try {
    db = await loadAllData();
    if (!location.hash) writeHash(state);
    renderPage();
  } catch (err) {
    contentEl.innerHTML =
      '<div class="state-box" role="alert"><p class="state-box__title">Data gagal dimuat. Periksa koneksi, lalu muat ulang halaman.</p></div>';
  }
}

init();
