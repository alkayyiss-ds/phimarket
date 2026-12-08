const VALID_PAGES = ['ringkasan', 'produk', 'cabang', 'detail'];
const VALID_METRICS = ['penjualan', 'laba_kotor', 'laba_bersih', 'unit'];
const VALID_GROUPS = ['jenis', 'produk', 'cabang', 'kota'];
const SIDEBAR_KEY = 'phimarket_sidebar_collapsed';

export function getDefaultState(defaultYear = 2008) {
  return {
    page: 'ringkasan',
    tahun: defaultYear,
    bulan: [],
    provinsi: '',
    kota: '',
    cabang: '',
    jenis: [],
    metrik: 'penjualan',
    kelompok: 'jenis',
    crossFilter: null,
    topLimit: 5,
  };
}

export function parseHash(defaultYear = 2008) {
  const state = getDefaultState(defaultYear);
  const raw = (location.hash || '').replace(/^#\/?/, '');
  if (!raw) return state;

  const [pathPart, queryPart] = raw.split('?');
  if (VALID_PAGES.includes(pathPart)) {
    state.page = pathPart;
  }
  if (!queryPart) return state;

  const params = new URLSearchParams(queryPart);
  const yr = Number(params.get('tahun'));
  if (yr) state.tahun = yr;

  const bulanStr = params.get('bulan');
  if (bulanStr) {
    state.bulan = bulanStr.split(',').map(Number).filter((m) => m >= 1 && m <= 12);
  }
  state.provinsi = params.get('provinsi') || '';
  state.kota = params.get('kota') || '';
  state.cabang = params.get('cabang') || '';

  const jenisStr = params.get('jenis');
  if (jenisStr) {
    state.jenis = jenisStr.split(',').filter(Boolean);
  }

  const metrik = params.get('metrik');
  if (VALID_METRICS.includes(metrik)) state.metrik = metrik;

  const kelompok = params.get('kelompok');
  if (VALID_GROUPS.includes(kelompok)) state.kelompok = kelompok;

  const cfDim = params.get('cf_dim');
  const cfVal = params.get('cf_val');
  const cfLabel = params.get('cf_label');
  if (cfDim && cfVal) {
    state.crossFilter = { dim: cfDim, value: cfVal, label: cfLabel || cfVal };
  }
  return state;
}

export function writeHash(state) {
  const params = new URLSearchParams();
  params.set('tahun', String(state.tahun));
  if (state.bulan.length > 0 && state.bulan.length < 12) {
    params.set('bulan', [...state.bulan].sort((a, b) => a - b).join(','));
  }
  if (state.provinsi) params.set('provinsi', state.provinsi);
  if (state.kota) params.set('kota', state.kota);
  if (state.cabang) params.set('cabang', state.cabang);
  if (state.jenis.length > 0) params.set('jenis', state.jenis.join(','));
  params.set('metrik', state.metrik);
  params.set('kelompok', state.kelompok);
  if (state.crossFilter) {
    params.set('cf_dim', state.crossFilter.dim);
    params.set('cf_val', state.crossFilter.value);
    params.set('cf_label', state.crossFilter.label);
  }
  const next = `#/${state.page}?${params.toString()}`;
  if (location.hash !== next) {
    history.replaceState(null, '', next);
  }
}

export function loadSidebarCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed) {
  try {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? '1' : '0');
  } catch {
    // Ignore storage errors in restricted environments
  }
}
