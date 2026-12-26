import { ACADEMIC_YEAR, ICONS, ROLE_META, SCHOOL_NAME } from '../data/constants.js';
import { esc } from '../data/helpers.js';
import { getDefaultTab, saveSession, store, toggleTheme } from '../data/state.js';
import { showToast } from '../components/ui.js';

export function renderLoginView() {
  const { state, ui } = store;
  const demoCreds = [
    { role: 'parent', label: 'Parent (Hamza)', user: 'parent.hamza', pass: 'Parent@123' },
    { role: 'teacher', label: 'Teacher (Sana)', user: 'teacher.sana', pass: 'Teach@123' },
    { role: 'management', label: 'School Management', user: 'principal.admin', pass: 'Admin@123' },
    { role: 'kpo', label: 'KPO Operator', user: 'kpo.bilal', pass: 'Kpo@123' }
  ];

  const roleTabs = ['parent', 'teacher', 'management', 'kpo'].map(r => {
    const active = ui.loginRole === r;
    return `
      <button type="button" data-login-role="${r}" class="px-3 py-2 rounded-lg text-xs font-medium transition whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--content)]'}">
        ${ROLE_META[r].icon}
        <span>${ROLE_META[r].label}</span>
      </button>
    `;
  }).join('');

  const activeMeta = ROLE_META[ui.loginRole];

  return `
    <div class="min-h-screen flex flex-col lg:flex-row bg-[var(--background)]">
      <!-- Brand Panel -->
      <div class="lg:w-[46%] bg-[var(--sidebar)] border-b lg:border-b-0 lg:border-r border-[var(--border)] p-6 sm:p-10 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
                ${ICONS.school}
              </div>
              <div>
                <h1 class="text-lg font-semibold tracking-tight text-[var(--foreground)] leading-tight">${SCHOOL_NAME}</h1>
                <p class="text-xs text-[var(--muted-foreground)]">Integrated School Management System</p>
              </div>
            </div>
            <button type="button" data-theme-toggle class="p-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--content)] cursor-pointer" title="Switch light / dark theme" aria-label="Switch theme">
              ${ui.theme === 'dark' ? ICONS.sun : ICONS.moon}
            </button>
          </div>

          <div class="mt-8 lg:mt-12 max-w-md space-y-4">
            <h2 class="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--foreground)] leading-snug">
              One unified workspace for every role on campus.
            </h2>
            <p class="text-sm text-[var(--muted-foreground)] leading-relaxed">
              Dedicated username and password access for Parents, Teachers, School Management, and KPO Data Entry Operators — all connected to live charts, payroll, attendance, fees, and registration records.
            </p>
          </div>

          <div class="mt-8 grid grid-cols-2 gap-3 max-w-md">
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5">
              <div class="text-xl font-semibold tabular-nums text-[var(--foreground)]">${state.students.length}</div>
              <div class="text-xs text-[var(--muted-foreground)] mt-0.5">Enrolled Students</div>
            </div>
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5">
              <div class="text-xl font-semibold tabular-nums text-[var(--foreground)]">${state.teachers.length}</div>
              <div class="text-xs text-[var(--muted-foreground)] mt-0.5">Active Faculty</div>
            </div>
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5">
              <div class="text-xl font-semibold tabular-nums text-[var(--foreground)]">4</div>
              <div class="text-xs text-[var(--muted-foreground)] mt-0.5">Role Portals</div>
            </div>
            <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5">
              <div class="text-xl font-semibold tabular-nums text-[var(--foreground)]">${state.users.filter(u => u.active).length}</div>
              <div class="text-xs text-[var(--muted-foreground)] mt-0.5">Active Accounts</div>
            </div>
          </div>
        </div>

        <div class="mt-8 pt-5 border-t border-[var(--border)] text-xs text-[var(--muted-foreground)] flex flex-wrap items-center justify-between gap-2">
          <span>Academic Session ${ACADEMIC_YEAR}</span>
          <span>Browser demo storage (localStorage)</span>
        </div>
      </div>

      <!-- Sign-In Panel -->
      <div class="flex-1 flex items-center justify-center p-5 sm:p-10">
        <div class="w-full max-w-md space-y-5 fade-in">
          <div>
            <h2 class="text-xl font-semibold text-[var(--foreground)]">${activeMeta.fullTitle}</h2>
            <p class="text-sm text-[var(--muted-foreground)] mt-1">${activeMeta.subtitle}</p>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[var(--card)] border border-[var(--border)] rounded-xl">
            ${roleTabs}
          </div>

          <form id="login-form" class="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 sm:p-6 space-y-4">
            ${ui.loginError ? `
              <div class="soft-badge-error border border-[var(--error)]/30 rounded-lg px-3 py-2 text-xs font-medium">
                ${esc(ui.loginError)}
              </div>
            ` : ''}

            <div class="space-y-1.5">
              <label for="login-username" class="block text-xs font-medium text-[var(--foreground)]">Username</label>
              <input id="login-username" name="username" type="text" autocomplete="username" required
                placeholder="e.g. ${esc(demoCreds.find(c => c.role === ui.loginRole).user)}"
                class="w-full px-3.5 py-2.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder-[var(--placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
            </div>

            <div class="space-y-1.5">
              <label for="login-password" class="block text-xs font-medium text-[var(--foreground)]">Password</label>
              <div class="relative">
                <input id="login-password" name="password" type="${ui.showPassword ? 'text' : 'password'}" autocomplete="current-password" required
                  placeholder="Enter password"
                  class="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder-[var(--placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                <button type="button" id="toggle-pw-btn" class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer" aria-label="Show or hide password">
                  ${ui.showPassword ? ICONS.eyeOff : ICONS.eye}
                </button>
              </div>
            </div>

            <button type="submit" class="w-full py-2.5 px-4 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-95 transition cursor-pointer">
              Sign in to ${activeMeta.label} Portal
            </button>
          </form>

          <div class="space-y-2">
            <div class="text-xs font-medium text-[var(--muted-foreground)]">Quick-fill demo accounts (separate login per role):</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${demoCreds.map(c => `
                <button type="button" data-quick-fill='${JSON.stringify(c)}'
                  class="text-left p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] transition cursor-pointer">
                  <div class="text-xs font-semibold text-[var(--foreground)]">${esc(c.label)}</div>
                  <div class="text-xs font-mono text-[var(--muted-foreground)] mt-0.5">${esc(c.user)} / ${esc(c.pass)}</div>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function wireLoginEvents(render) {
  const { state, ui } = store;

  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => { toggleTheme(); render(); });
  });

  document.querySelectorAll('[data-login-role]').forEach(btn => {
    btn.addEventListener('click', () => {
      ui.loginRole = btn.getAttribute('data-login-role');
      ui.loginError = '';
      render();
    });
  });

  const togglePw = document.getElementById('toggle-pw-btn');
  if (togglePw) {
    togglePw.addEventListener('click', () => {
      const pwInput = document.getElementById('login-password');
      const curVal = pwInput ? pwInput.value : '';
      const userVal = (document.getElementById('login-username') || {}).value || '';
      ui.showPassword = !ui.showPassword;
      render();
      const u2 = document.getElementById('login-username');
      const p2 = document.getElementById('login-password');
      if (u2) u2.value = userVal;
      if (p2) p2.value = curVal;
    });
  }

  document.querySelectorAll('[data-quick-fill]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cred = JSON.parse(btn.getAttribute('data-quick-fill'));
      ui.loginRole = cred.role;
      ui.loginError = '';
      render();
      const u = document.getElementById('login-username');
      const p = document.getElementById('login-password');
      if (u) u.value = cred.user;
      if (p) p.value = cred.pass;
      showToast(`Filled ${cred.label} credentials`);
    });
  });

  const form = document.getElementById('login-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = form.username.value.trim().toLowerCase();
      const password = form.password.value;
      const user = state.users.find(u => u.username.toLowerCase() === username);
      if (!user) {
        ui.loginError = `No account found with username "${form.username.value.trim()}".`;
        render();
        return;
      }
      if (!user.active) {
        ui.loginError = 'This account has been disabled by School Management.';
        render();
        return;
      }
      if (user.role !== ui.loginRole) {
        ui.loginError = `Account "${user.username}" belongs to ${ROLE_META[user.role].label}. Please switch to the ${ROLE_META[user.role].label} tab.`;
        render();
        return;
      }
      if (user.password !== password) {
        ui.loginError = 'Incorrect password. Please try again or use a demo account below.';
        render();
        return;
      }
      store.session = { userId: user.id };
      saveSession();
      ui.loginError = '';
      ui.activeTab = getDefaultTab(user.role);
      ui.kpoLastCreatedCred = null;
      showToast(`Signed in as ${user.displayName}`);
      render();
    });
  }
}
