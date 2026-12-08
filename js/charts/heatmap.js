import {
  formatMetricValue,
  formatRupiah,
  formatUnit,
  metricLabel,
  MONTHS_ID,
  readToken,
} from '../format.js';

function lerpColor(hexA, hexB, t) {
  const pa = [parseInt(hexA.slice(1, 3), 16), parseInt(hexA.slice(3, 5), 16), parseInt(hexA.slice(5, 7), 16)];
  const pb = [parseInt(hexB.slice(1, 3), 16), parseInt(hexB.slice(3, 5), 16), parseInt(hexB.slice(5, 7), 16)];
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const b = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

export function renderHeatmapPanel(rows, metric, branches, colClass = 'col-12') {
  const section = document.createElement('section');
  section.className = `panel ${colClass}`;

  const cabMap = new Map();
  branches.forEach((b) => {
    cabMap.set(b.kode_cabang, {
      kode: b.kode_cabang,
      nama: b.nama_cabang.replace('PHI Mini Market - ', ''),
      months: Array(12).fill(0),
    });
  });

  rows.forEach((r) => {
    const entry = cabMap.get(r.kode_cabang);
    if (entry) entry.months[r.bulan - 1] += r[metric];
  });

  const activeBranches = [...cabMap.values()].filter((b) => b.months.some((v) => v > 0));
  const allVals = activeBranches.flatMap((b) => b.months).filter((v) => v > 0);
  const minVal = allVals.length ? Math.min(...allVals) : 0;
  const maxVal = allVals.length ? Math.max(...allVals) : 1;

  let peakBranch = '';
  let peakMonth = '';
  let peakVal = -1;
  activeBranches.forEach((b) => {
    b.months.forEach((v, idx) => {
      if (v > peakVal) {
        peakVal = v;
        peakBranch = b.nama;
        peakMonth = MONTHS_ID[idx];
      }
    });
  });

  const head = document.createElement('div');
  head.className = 'panel__head';
  const titleWrap = document.createElement('div');
  const h2 = document.createElement('h2');
  h2.className = 'panel__title';
  h2.textContent = peakVal > 0
    ? `${metricLabel(metric)} tertinggi tercatat di ${peakBranch} pada ${peakMonth} (${formatMetricValue(metric, peakVal)})`
    : `${metricLabel(metric)} per cabang dan bulan`;
  const sub = document.createElement('p');
  sub.className = 'panel__sub';
  sub.textContent = `Peta panas cabang × bulan untuk metrik ${metricLabel(metric).toLowerCase()}`;
  titleWrap.append(h2, sub);
  head.appendChild(titleWrap);

  const wrap = document.createElement('div');
  wrap.className = 'heatmap-wrap';
  const table = document.createElement('table');
  table.className = 'heatmap-table';

  const thead = document.createElement('thead');
  const headTr = document.createElement('tr');
  const thCab = document.createElement('th');
  thCab.textContent = 'Cabang';
  headTr.appendChild(thCab);
  MONTHS_ID.forEach((m) => {
    const th = document.createElement('th');
    th.textContent = m;
    headTr.appendChild(th);
  });
  thead.appendChild(headTr);

  const lowColor = readToken('--daun-lembut');
  const highColor = readToken('--daun');
  const teksDark = readToken('--teks');
  const teksLight = readToken('--putih');

  const tbody = document.createElement('tbody');
  activeBranches.forEach((b) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.textContent = b.nama;
    tr.appendChild(th);

    b.months.forEach((v, idx) => {
      const td = document.createElement('td');
      td.className = 'heatmap-cell';
      if (v <= 0) {
        td.textContent = '–';
        td.style.background = readToken('--kertas');
        td.style.color = readToken('--teks-redup');
      } else {
        const t = maxVal > minVal ? (v - minVal) / (maxVal - minVal) : 0.5;
        td.style.background = lerpColor(lowColor, highColor, t);
        td.style.color = t > 0.55 ? teksLight : teksDark;
        td.textContent =
          metric === 'unit'
            ? `${Math.round(v / 1000)} rb`
            : `${(v / 1e9).toFixed(2).replace('.', ',')} M`;
        td.title = `${b.nama} · ${MONTHS_ID[idx]}: ${metric === 'unit' ? formatUnit(v) : formatRupiah(v)}`;
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  table.append(thead, tbody);
  wrap.appendChild(table);

  const legend = document.createElement('div');
  legend.className = 'heatmap-legend';
  legend.innerHTML = `<span>${formatMetricValue(metric, minVal)}</span><span class="heatmap-scale" aria-hidden="true"></span><span>${formatMetricValue(metric, maxVal)}</span>`;

  section.append(head, wrap, legend);
  return section;
}
