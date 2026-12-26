import { ICONS } from '../data/constants.js';
import { esc } from '../data/helpers.js';

export function kpiCard(label, value, sub, iconSvg, badgeText = '', badgeTone = 'soft-badge-muted') {
  return `
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex flex-col gap-2 min-w-0">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-[var(--muted-foreground)]">${esc(label)}</span>
        <span class="text-[var(--muted-foreground)]">${iconSvg}</span>
      </div>
      <div class="flex items-end justify-between gap-2 flex-wrap">
        <span class="text-xl sm:text-2xl font-semibold tracking-tight tabular-nums text-[var(--foreground)]">${esc(value)}</span>
        ${badgeText ? `<span class="text-xs font-medium px-2 py-0.5 rounded-full ${badgeTone}">${esc(badgeText)}</span>` : ''}
      </div>
      ${sub ? `<p class="text-xs text-[var(--muted-foreground)]">${esc(sub)}</p>` : ''}
    </div>
  `;
}

export function chartCard(title, subtitle, bodyHtml, headerRight = '') {
  return `
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 sm:p-5 min-w-0 flex flex-col">
      <div class="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div class="min-w-0">
          <h3 class="text-sm font-semibold text-[var(--foreground)]">${esc(title)}</h3>
          ${subtitle ? `<p class="text-xs text-[var(--muted-foreground)] mt-0.5">${esc(subtitle)}</p>` : ''}
        </div>
        ${headerRight}
      </div>
      <div class="flex-1 flex flex-col justify-center">${bodyHtml}</div>
    </div>
  `;
}

export function statusBadge(status) {
  const s = String(status || '').toLowerCase();
  let cls = 'soft-badge-muted';
  if (['paid', 'disbursed', 'active', 'excellent', 'a+', 'a'].includes(s)) cls = 'soft-badge-success';
  else if (['pending', 'scheduled', 'very good', 'b', 'c'].includes(s)) cls = 'soft-badge-warning';
  else if (['overdue', 'disabled', 'absent', 'f', 'needs focus'].includes(s)) cls = 'soft-badge-error';
  return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${cls}">${esc(status)}</span>`;
}

export function inputField(id, label, value, type, placeholder, required) {
  return `
    <div>
      <label for="${id}" class="block text-xs font-medium text-[var(--foreground)] mb-1">${esc(label)}</label>
      <input id="${id}" name="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}
        class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder-[var(--placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
    </div>
  `;
}

export function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  const tone = type === 'error' ? 'soft-badge-error' : type === 'warning' ? 'soft-badge-warning' : 'soft-badge-success';
  el.className = 'fade-in bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-lg px-3.5 py-2.5 flex items-center gap-2.5 text-sm';
  el.innerHTML = `<span class="w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${tone}">${type === 'error' ? ICONS.close : ICONS.check}</span><span class="text-[var(--foreground)]">${esc(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 200ms ease';
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

export function openModal(title, bodyHtml, widthClass = 'max-w-lg') {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/50 fade-in" id="modal-backdrop">
      <div class="w-full ${widthClass} bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div class="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)]">
          <h3 class="text-base font-semibold text-[var(--foreground)]">${esc(title)}</h3>
          <button type="button" id="modal-close-btn" class="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--content)]" aria-label="Close modal">${ICONS.close}</button>
        </div>
        <div class="p-5 overflow-y-auto">${bodyHtml}</div>
      </div>
    </div>
  `;
  root.querySelector('#modal-close-btn').addEventListener('click', closeModal);
  root.querySelector('#modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}
