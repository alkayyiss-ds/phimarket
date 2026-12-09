import { readToken } from '../format.js';

export function renderSparkline(values, { hero = false } = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 72 24');
  svg.setAttribute('class', 'kpi-spark');
  svg.setAttribute('aria-hidden', 'true');

  if (!values || values.length === 0) return svg;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 3;
  const w = 72 - pad * 2;
  const h = 24 - pad * 2;

  const pts = values.map((v, i) => {
    const x = pad + (values.length === 1 ? w / 2 : (i / (values.length - 1)) * w);
    const y = pad + h - ((v - min) / span) * h;
    return [x, y];
  });

  const path = document.createElementNS(ns, 'path');
  path.setAttribute(
    'd',
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  );
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', hero ? readToken('--lime-pil') : readToken('--daun'));
  path.setAttribute('stroke-width', '1.75');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);

  const last = pts[pts.length - 1];
  const dot = document.createElementNS(ns, 'circle');
  dot.setAttribute('cx', last[0].toFixed(1));
  dot.setAttribute('cy', last[1].toFixed(1));
  dot.setAttribute('r', '2.5');
  dot.setAttribute('fill', hero ? readToken('--putih') : readToken('--hutan'));
  svg.appendChild(dot);

  return svg;
}
