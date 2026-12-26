export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtPKR(val) {
  const num = Math.round(Number(val) || 0);
  const sign = num < 0 ? '-' : '';
  return sign + 'Rs. ' + Math.abs(num).toLocaleString('en-PK');
}

export function fmtCompactPKR(val) {
  const num = Number(val) || 0;
  if (Math.abs(num) >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (Math.abs(num) >= 1000) return Math.round(num / 1000) + 'k';
  return String(Math.round(num));
}

export function fmtPct(val, digits = 1) {
  return (Number(val) || 0).toFixed(digits) + '%';
}

export function calcGrade(pct) {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

export function slugUsername(name, prefix) {
  const clean = String(name || 'user').toLowerCase().trim().split(/\s+/)[0].replace(/[^a-z0-9]/g, '');
  return `${prefix}.${clean || 'user'}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function sum(arr) {
  return arr.reduce((a, b) => a + (Number(b) || 0), 0);
}

export function downloadCSV(filename, headers, rows, onDone) {
  const escapeCell = (c) => `"${String(c ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escapeCell).join(','), ...rows.map(r => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  if (onDone) onDone(`Exported ${filename}`);
}
