import { esc } from '../data/helpers.js';

const tooltipEl = () => document.getElementById('chart-tooltip');

function showTooltip(evt, html) {
  const tip = tooltipEl();
  if (!tip) return;
  tip.innerHTML = html;
  tip.classList.add('visible');
  moveTooltip(evt);
}

function moveTooltip(evt) {
  const tip = tooltipEl();
  if (!tip || !tip.classList.contains('visible')) return;
  const pad = 12;
  const x = (evt.touches ? evt.touches[0].clientX : evt.clientX) || 0;
  const y = (evt.touches ? evt.touches[0].clientY : evt.clientY) || 0;
  const rect = tip.getBoundingClientRect();
  let left = x + pad;
  let top = y - rect.height - pad;
  if (left + rect.width > window.innerWidth - 10) left = x - rect.width - pad;
  if (left < 10) left = 10;
  if (top < 10) top = y + pad;
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}

export function hideTooltip() {
  const tip = tooltipEl();
  if (tip) tip.classList.remove('visible');
}

export function bindChartTooltips(rootEl) {
  rootEl.querySelectorAll('[data-tip]').forEach(node => {
    node.addEventListener('mouseenter', (e) => showTooltip(e, node.getAttribute('data-tip')));
    node.addEventListener('mousemove', moveTooltip);
    node.addEventListener('mouseleave', hideTooltip);
  });
}

export function buildBarChartHtml({ labels, series, stacked = false, yFormat = (v) => String(v), height = 240, maxOverride = null }) {
  const n = labels.length;
  if (!n) return `<div class="py-10 text-center text-sm text-[var(--muted-foreground)]">No data available</div>`;
  const W = 620;
  const H = height;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  let maxVal = 0;
  if (stacked) {
    for (let i = 0; i < n; i++) {
      const total = series.reduce((acc, s) => acc + (Number(s.data[i]) || 0), 0);
      if (total > maxVal) maxVal = total;
    }
  } else {
    series.forEach(s => s.data.forEach(v => { if ((Number(v) || 0) > maxVal) maxVal = Number(v) || 0; }));
  }
  if (maxOverride !== null) maxVal = Math.max(maxVal, maxOverride);
  maxVal = maxVal <= 0 ? 10 : Math.ceil(maxVal * 1.12);

  let gridSvg = '';
  for (let t = 0; t <= 4; t++) {
    const val = (maxVal / 4) * t;
    const y = padT + plotH - (val / maxVal) * plotH;
    gridSvg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1" ${t === 0 ? '' : 'stroke-dasharray="3 3"'} />`;
    gridSvg += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--muted-foreground)" font-size="12">${esc(yFormat(val))}</text>`;
  }

  const slotW = plotW / n;
  let barsSvg = '';
  let xLabelsSvg = '';

  labels.forEach((lbl, i) => {
    const slotX = padL + i * slotW;
    xLabelsSvg += `<text x="${(slotX + slotW / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12">${esc(lbl)}</text>`;

    if (stacked) {
      const barW = Math.min(34, Math.max(10, slotW * 0.56));
      const x = slotX + (slotW - barW) / 2;
      let yCursor = padT + plotH;
      const totalAtI = series.reduce((a, s) => a + (Number(s.data[i]) || 0), 0);
      series.forEach((s, si) => {
        const val = Number(s.data[i]) || 0;
        if (val <= 0) return;
        const h = Math.max(2, (val / maxVal) * plotH);
        yCursor -= h;
        const tip = esc(`<strong>${lbl}</strong><br/><span style="color:${s.color}">&#9679;</span> ${s.name}: <b>${yFormat(val)}</b><br/>Total: ${yFormat(totalAtI)}`);
        const rx = si === series.length - 1 ? '3' : '0';
        barsSvg += `<rect class="chart-bar" x="${x.toFixed(1)}" y="${yCursor.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${s.color}" data-tip="${tip}" />`;
      });
    } else {
      const m = series.length;
      const groupW = Math.min(slotW * 0.72, m * 24 + (m - 1) * 4);
      const barW = Math.max(6, (groupW - (m - 1) * 4) / m);
      const startX = slotX + (slotW - groupW) / 2;
      series.forEach((s, si) => {
        const val = Number(s.data[i]) || 0;
        const h = Math.max(val > 0 ? 2 : 0, (val / maxVal) * plotH);
        const x = startX + si * (barW + 4);
        const y = padT + plotH - h;
        const tip = esc(`<strong>${lbl}</strong><br/><span style="color:${s.color}">&#9679;</span> ${s.name}: <b>${yFormat(val)}</b>`);
        barsSvg += `<rect class="chart-bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${s.color}" data-tip="${tip}" />`;
      });
    }
  });

  const legendHtml = series.length > 1 ? `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 px-1 text-xs text-[var(--muted-foreground)]">
      ${series.map(s => `<span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm inline-block" style="background:${s.color}"></span>${esc(s.name)}</span>`).join('')}
    </div>
  ` : '';

  return `
    <div class="w-full overflow-x-auto">
      <svg viewBox="0 0 ${W} ${H}" class="w-full min-w-[440px] h-auto block" role="img">
        ${gridSvg}
        ${barsSvg}
        ${xLabelsSvg}
      </svg>
    </div>
    ${legendHtml}
  `;
}

export function buildLineChartHtml({ labels, series, yFormat = (v) => String(v), height = 235, minOverride = 0, maxOverride = null }) {
  const n = labels.length;
  if (!n) return `<div class="py-10 text-center text-sm text-[var(--muted-foreground)]">No data available</div>`;
  const W = 620;
  const H = height;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  let maxVal = maxOverride !== null ? maxOverride : 0;
  let minVal = minOverride;
  series.forEach(s => s.data.forEach(v => {
    const num = Number(v) || 0;
    if (num > maxVal) maxVal = num;
    if (minOverride === null && num < minVal) minVal = num;
  }));
  if (maxOverride === null) maxVal = maxVal <= minVal ? minVal + 10 : maxVal * 1.12;
  const span = Math.max(1, maxVal - minVal);

  const xAt = (i) => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yAt = (v) => padT + plotH - (((Number(v) || 0) - minVal) / span) * plotH;

  let gridSvg = '';
  for (let t = 0; t <= 4; t++) {
    const val = minVal + (span / 4) * t;
    const y = yAt(val);
    gridSvg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1" ${t === 0 ? '' : 'stroke-dasharray="3 3"'} />`;
    gridSvg += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--muted-foreground)" font-size="12">${esc(yFormat(val))}</text>`;
  }

  const xLabelsSvg = labels.map((lbl, i) => `<text x="${xAt(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--muted-foreground)" font-size="12">${esc(lbl)}</text>`).join('');

  let pathsSvg = '';
  let dotsSvg = '';
  series.forEach((s, si) => {
    const pts = s.data.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
    if (si === 0 && s.area) {
      const areaPts = `${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} ${pts} ${xAt(n - 1).toFixed(1)},${(padT + plotH).toFixed(1)}`;
      pathsSvg += `<polygon points="${areaPts}" fill="${s.color}" fill-opacity="0.12" />`;
    }
    pathsSvg += `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${pts}" />`;
    s.data.forEach((v, i) => {
      const summary = series.map(sr => `<span style="color:${sr.color}">&#9679;</span> ${sr.name}: <b>${yFormat(sr.data[i])}</b>`).join('<br/>');
      const tip = esc(`<strong>${labels[i]}</strong><br/>${summary}`);
      dotsSvg += `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(v).toFixed(1)}" r="4.2" fill="var(--card)" stroke="${s.color}" stroke-width="2.2" class="chart-bar" data-tip="${tip}" />`;
    });
  });

  const legendHtml = `
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 px-1 text-xs text-[var(--muted-foreground)]">
      ${series.map(s => `<span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 rounded inline-block" style="background:${s.color}"></span>${esc(s.name)}</span>`).join('')}
    </div>
  `;

  return `
    <div class="w-full overflow-x-auto">
      <svg viewBox="0 0 ${W} ${H}" class="w-full min-w-[440px] h-auto block" role="img">
        ${gridSvg}
        ${pathsSvg}
        ${dotsSvg}
        ${xLabelsSvg}
      </svg>
    </div>
    ${legendHtml}
  `;
}

export function buildDonutChartHtml({ items, centerLabel = 'Total', centerValue = '', formatVal = (v) => String(v), size = 190 }) {
  const clean = items.filter(it => (Number(it.value) || 0) > 0);
  const total = clean.reduce((acc, it) => acc + (Number(it.value) || 0), 0);
  const r = 68;
  const cx = 95;
  const cy = 95;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const slicesSvg = total === 0
    ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="24" />`
    : clean.map(it => {
        const val = Number(it.value) || 0;
        const pct = (val / total) * 100;
        const seg = (val / total) * circ;
        const dash = `${Math.max(1, seg).toFixed(2)} ${circ.toFixed(2)}`;
        const curOffset = -offset;
        offset += seg;
        const tip = esc(`<strong>${it.label}</strong><br/>Value: <b>${formatVal(val)}</b> (${pct.toFixed(1)}%)`);
        return `<circle class="donut-slice" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${it.color}" stroke-width="24" stroke-dasharray="${dash}" stroke-dashoffset="${curOffset.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" data-tip="${tip}" />`;
      }).join('');

  const displayCenter = centerValue || formatVal(total);

  const legendHtml = items.map(it => {
    const val = Number(it.value) || 0;
    const pct = total > 0 ? (val / total) * 100 : 0;
    return `
      <div class="flex items-center justify-between gap-2 text-xs py-1">
        <span class="inline-flex items-center gap-2 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${it.color}"></span>
          <span class="text-[var(--foreground)] truncate">${esc(it.label)}</span>
        </span>
        <span class="tabular-nums shrink-0 text-[var(--muted-foreground)]">
          <strong class="text-[var(--foreground)] font-medium">${esc(formatVal(val))}</strong>
          <span class="ml-1">(${pct.toFixed(0)}%)</span>
        </span>
      </div>
    `;
  }).join('');

  return `
    <div class="flex flex-col sm:flex-row items-center gap-4">
      <div class="relative shrink-0" style="width:${size}px;height:${size}px;">
        <svg viewBox="0 0 190 190" class="w-full h-full block" role="img">
          ${slicesSvg}
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
          <span class="text-xs text-[var(--muted-foreground)] leading-tight">${esc(centerLabel)}</span>
          <span class="text-base font-semibold tabular-nums text-[var(--foreground)] mt-0.5 leading-tight">${esc(displayCenter)}</span>
        </div>
      </div>
      <div class="w-full min-w-0 flex-1 divide-y divide-[var(--border)]/60">
        ${legendHtml}
      </div>
    </div>
  `;
}
