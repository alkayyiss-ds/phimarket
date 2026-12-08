function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const cols = lines[i].split(',');
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = cols[j];
    }
    rows.push(obj);
  }
  return rows;
}

export async function loadAllData() {
  const [faktaRes, prodRes, cabRes, harianRes] = await Promise.all([
    fetch('./data/fakta_bulanan.csv'),
    fetch('./data/dim_produk.json'),
    fetch('./data/dim_cabang.json'),
    fetch('./data/harian_total.csv'),
  ]);

  if (!faktaRes.ok || !prodRes.ok || !cabRes.ok || !harianRes.ok) {
    throw new Error('Gagal memuat berkas data.');
  }

  const [faktaText, products, branches, harianText] = await Promise.all([
    faktaRes.text(),
    prodRes.json(),
    cabRes.json(),
    harianRes.text(),
  ]);

  const prodMap = new Map(products.map((p) => [p.kode_produk, p]));
  const cabMap = new Map(branches.map((c) => [c.kode_cabang, c]));

  const facts = parseCsv(faktaText).map((r) => {
    const p = prodMap.get(r.kode_produk) || {};
    const c = cabMap.get(r.kode_cabang) || {};
    const penjualan = Number(r.penjualan);
    const hpp = Number(r.hpp);
    const biaya = Number(r.biaya);
    const laba_kotor = penjualan - hpp;
    const laba_bersih = laba_kotor - biaya;
    return {
      tahun: Number(r.tahun),
      bulan: Number(r.bulan),
      kode_cabang: r.kode_cabang,
      nama_cabang: c.nama_cabang || r.kode_cabang,
      kode_kota: c.kode_kota || '',
      nama_kota: c.nama_kota || '',
      kode_propinsi: c.kode_propinsi || '',
      nama_propinsi: c.nama_propinsi || '',
      kode_produk: r.kode_produk,
      nama_produk: p.nama_produk || r.kode_produk,
      jenis: p.jenis || 'Lainnya',
      kode_satuan: p.kode_satuan || '',
      jumlah: Number(r.jumlah),
      unit: Number(r.unit),
      penjualan,
      hpp,
      biaya,
      laba_kotor,
      laba_bersih,
    };
  });

  const daily = parseCsv(harianText).map((r) => {
    const penjualan = Number(r.penjualan);
    const hpp = Number(r.hpp);
    const biaya = Number(r.biaya);
    return {
      tanggal: r.tanggal,
      bulan: Number(r.tanggal.slice(5, 7)),
      penjualan,
      hpp,
      biaya,
      laba_kotor: penjualan - hpp,
      laba_bersih: penjualan - hpp - biaya,
    };
  });

  const years = [...new Set(facts.map((f) => f.tahun))].sort((a, b) => b - a);
  const jenisList = [...new Set(products.map((p) => p.jenis))].sort();

  return { facts, daily, products, branches, prodMap, cabMap, years, jenisList };
}

function matchesNonMonthFilters(row, state, skipCrossFilter = false) {
  if (row.tahun !== state.tahun) return false;
  if (state.provinsi && row.kode_propinsi !== state.provinsi) return false;
  if (state.kota && row.kode_kota !== state.kota) return false;
  if (state.cabang && row.kode_cabang !== state.cabang) return false;
  if (state.jenis.length > 0 && !state.jenis.includes(row.jenis)) return false;
  if (!skipCrossFilter && state.crossFilter) {
    const { dim, value } = state.crossFilter;
    if (dim === 'jenis' && row.jenis !== value) return false;
    if (dim === 'produk' && row.kode_produk !== value) return false;
    if (dim === 'cabang' && row.kode_cabang !== value) return false;
    if (dim === 'kota' && row.kode_kota !== value) return false;
  }
  return true;
}

export function sumMetrics(rows) {
  let penjualan = 0;
  let hpp = 0;
  let biaya = 0;
  let jumlah = 0;
  let unit = 0;
  for (const r of rows) {
    penjualan += r.penjualan;
    hpp += r.hpp;
    biaya += r.biaya;
    jumlah += r.jumlah;
    unit += r.unit;
  }
  const laba_kotor = penjualan - hpp;
  const laba_bersih = laba_kotor - biaya;
  const gross_margin = penjualan > 0 ? (laba_kotor / penjualan) * 100 : 0;
  const net_margin = penjualan > 0 ? (laba_bersih / penjualan) * 100 : 0;
  const biaya_pct_penjualan = penjualan > 0 ? (biaya / penjualan) * 100 : 0;
  const biaya_pct_lk = laba_kotor > 0 ? (biaya / laba_kotor) * 100 : 0;
  return {
    penjualan,
    hpp,
    biaya,
    laba_kotor,
    laba_bersih,
    gross_margin,
    net_margin,
    biaya_pct_penjualan,
    biaya_pct_lk,
    jumlah,
    unit,
  };
}

export function groupByDimension(rows, dim) {
  const map = new Map();
  for (const r of rows) {
    let key = '';
    let label = '';
    let extra = '';
    if (dim === 'jenis') {
      key = r.jenis;
      label = r.jenis;
    } else if (dim === 'produk') {
      key = r.kode_produk;
      label = r.nama_produk;
      extra = r.jenis;
    } else if (dim === 'cabang') {
      key = r.kode_cabang;
      label = r.nama_cabang;
      extra = r.nama_kota;
    } else if (dim === 'kota') {
      key = r.kode_kota;
      label = r.nama_kota;
      extra = r.nama_propinsi;
    }
    let acc = map.get(key);
    if (!acc) {
      acc = {
        key,
        label,
        extra,
        penjualan: 0,
        hpp: 0,
        biaya: 0,
        jumlah: 0,
        unit: 0,
      };
      map.set(key, acc);
    }
    acc.penjualan += r.penjualan;
    acc.hpp += r.hpp;
    acc.biaya += r.biaya;
    acc.jumlah += r.jumlah;
    acc.unit += r.unit;
  }
  const list = [];
  for (const item of map.values()) {
    item.laba_kotor = item.penjualan - item.hpp;
    item.laba_bersih = item.laba_kotor - item.biaya;
    item.gross_margin = item.penjualan > 0 ? (item.laba_kotor / item.penjualan) * 100 : 0;
    item.net_margin = item.penjualan > 0 ? (item.laba_bersih / item.penjualan) * 100 : 0;
    item.biaya_pct = item.penjualan > 0 ? (item.biaya / item.penjualan) * 100 : 0;
    list.push(item);
  }
  return list;
}

const memoCache = new Map();

export function computeDashboardData(db, state) {
  const cacheKey = JSON.stringify({
    tahun: state.tahun,
    bulan: state.bulan,
    provinsi: state.provinsi,
    kota: state.kota,
    cabang: state.cabang,
    jenis: state.jenis,
    metrik: state.metrik,
    kelompok: state.kelompok,
    crossFilter: state.crossFilter,
  });
  if (memoCache.has(cacheKey)) {
    return memoCache.get(cacheKey);
  }

  const yearRows = db.facts.filter((r) => matchesNonMonthFilters(r, state, false));
  const filteredRows =
    state.bulan.length > 0
      ? yearRows.filter((r) => state.bulan.includes(r.bulan))
      : yearRows;

  const totals = sumMetrics(filteredRows);

  // Monthly 1..12 series (filtered by non-month filters)
  const monthly = Array.from({ length: 12 }, (_, idx) => ({
    bulan: idx + 1,
    penjualan: 0,
    hpp: 0,
    biaya: 0,
    jumlah: 0,
    unit: 0,
  }));
  for (const r of yearRows) {
    const m = monthly[r.bulan - 1];
    m.penjualan += r.penjualan;
    m.hpp += r.hpp;
    m.biaya += r.biaya;
    m.jumlah += r.jumlah;
    m.unit += r.unit;
  }
  for (const m of monthly) {
    m.laba_kotor = m.penjualan - m.hpp;
    m.laba_bersih = m.laba_kotor - m.biaya;
    m.net_margin = m.penjualan > 0 ? (m.laba_bersih / m.penjualan) * 100 : 0;
    m.biaya_pct = m.penjualan > 0 ? (m.biaya / m.penjualan) * 100 : 0;
  }

  // MoM delta only if exactly 1 month selected and > 1
  const deltas = {
    penjualan: null,
    laba_kotor: null,
    laba_bersih: null,
    net_margin: null,
    unit: null,
  };
  if (state.bulan.length === 1 && state.bulan[0] > 1) {
    const cur = monthly[state.bulan[0] - 1];
    const prev = monthly[state.bulan[0] - 2];
    const pctChange = (a, b) => (b !== 0 ? ((a - b) / Math.abs(b)) * 100 : null);
    deltas.penjualan = pctChange(cur.penjualan, prev.penjualan);
    deltas.laba_kotor = pctChange(cur.laba_kotor, prev.laba_kotor);
    deltas.laba_bersih = pctChange(cur.laba_bersih, prev.laba_bersih);
    deltas.net_margin = prev.penjualan > 0 ? cur.net_margin - prev.net_margin : null;
    deltas.unit = pctChange(cur.unit, prev.unit);
  }

  // Ranking (if crossFilter is on the same dim, keep siblings visible so user can click again to release)
  const rankBaseRows =
    state.crossFilter && state.crossFilter.dim === state.kelompok
      ? db.facts.filter(
          (r) =>
            matchesNonMonthFilters(r, state, true) &&
            (state.bulan.length === 0 || state.bulan.includes(r.bulan))
        )
      : filteredRows;
  const ranking = groupByDimension(rankBaseRows, state.kelompok).sort(
    (a, b) => b[state.metrik] - a[state.metrik]
  );

  // Composition by Jenis
  const jenisBaseRows =
    state.crossFilter && state.crossFilter.dim === 'jenis'
      ? db.facts.filter(
          (r) =>
            matchesNonMonthFilters(r, state, true) &&
            (state.bulan.length === 0 || state.bulan.includes(r.bulan))
        )
      : filteredRows;
  const orderJenis = ['Buah', 'Makanan & Minuman', 'Sayur-Sayuran'];
  const byJenis = groupByDimension(jenisBaseRows, 'jenis').sort(
    (a, b) => orderJenis.indexOf(a.key) - orderJenis.indexOf(b.key)
  );

  const result = {
    filteredRows,
    totals,
    monthly,
    deltas,
    ranking,
    byJenis,
  };

  if (memoCache.size > 40) memoCache.clear();
  memoCache.set(cacheKey, result);
  return result;
}
