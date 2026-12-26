import { ACADEMIC_YEAR, ICONS, ROLE_META, SCHOOL_NAME } from '../data/constants.js';
import { esc } from '../data/helpers.js';
import { store } from '../data/state.js';

export function getNavItems(role) {
  if (role === 'parent') {
    return [
      { id: 'overview', label: 'Overview', icon: ICONS.dashboard },
      { id: 'attendance', label: 'Attendance', icon: ICONS.calendar },
      { id: 'fees', label: 'Fees & Challans', icon: ICONS.wallet },
      { id: 'results', label: 'Exam Results', icon: ICONS.award }
    ];
  }
  if (role === 'teacher') {
    return [
      { id: 'overview', label: 'Overview', icon: ICONS.dashboard },
      { id: 'attendance', label: 'Attendance', icon: ICONS.calendar },
      { id: 'salary', label: 'Salary & Payslip', icon: ICONS.wallet },
      { id: 'adjustments', label: 'Overtime & Incentives', icon: ICONS.clock }
    ];
  }
  if (role === 'management') {
    return [
      { id: 'overview', label: 'Executive Overview', icon: ICONS.dashboard },
      { id: 'academic', label: 'Academic & Enrollment', icon: ICONS.chartBar },
      { id: 'finance', label: 'Finance & Payroll', icon: ICONS.wallet },
      { id: 'credentials', label: 'Accounts & Access', icon: ICONS.key }
    ];
  }
  return [
    { id: 'student_reg', label: 'Student Registration', icon: ICONS.userPlus },
    { id: 'teacher_reg', label: 'Teacher Registration', icon: ICONS.briefcase },
    { id: 'quick_feed', label: 'Marks, Attendance & Payroll', icon: ICONS.edit },
    { id: 'records', label: 'Records & Export', icon: ICONS.database }
  ];
}

export function renderShell(user, mainHtml) {
  const { ui } = store;
  const meta = ROLE_META[user.role];
  const navItems = getNavItems(user.role);
  const activeNav = navItems.find(n => n.id === ui.activeTab) || navItems[0];
  ui.activeTab = activeNav.id;

  const navButtons = (compact = false) => navItems.map(item => {
    const active = item.id === ui.activeTab;
    if (compact) {
      return `<button type="button" data-nav-tab="${item.id}" class="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">${item.icon}<span>${esc(item.label)}</span></button>`;
    }
    return `<button type="button" data-nav-tab="${item.id}" class="w-full px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition text-left cursor-pointer ${active ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--content)]'}">${item.icon}<span class="truncate">${esc(item.label)}</span></button>`;
  }).join('');

  return `
    <div class="min-h-screen flex bg-[var(--background)]">
      <aside class="hidden md:flex w-64 shrink-0 flex-col bg-[var(--sidebar)] border-r border-[var(--border)] sticky top-0 h-screen no-print">
        <div class="p-4 border-b border-[var(--border)]">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
              ${ICONS.school}
            </div>
            <div class="min-w-0">
              <div class="text-sm font-semibold text-[var(--foreground)] truncate">${SCHOOL_NAME}</div>
              <div class="text-xs text-[var(--muted-foreground)] truncate">${meta.fullTitle}</div>
            </div>
          </div>
        </div>

        <nav class="p-3 space-y-1 flex-1 overflow-y-auto">
          <div class="px-3 pb-1.5 text-xs font-medium text-[var(--muted-foreground)]">Navigation</div>
          ${navButtons(false)}
        </nav>

        <div class="p-3 border-t border-[var(--border)] space-y-2">
          <div class="px-2.5 py-2 rounded-xl bg-[var(--card)] border border-[var(--border)]">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[var(--foreground)] truncate">${esc(user.displayName)}</span>
              <span class="text-xs px-1.5 py-0.5 rounded font-medium ${meta.badgeClass}">${meta.label}</span>
            </div>
            <div class="text-xs font-mono text-[var(--muted-foreground)] mt-0.5 truncate">@${esc(user.username)}</div>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" id="change-pw-btn" class="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--content)] inline-flex items-center justify-center gap-1 cursor-pointer">${ICONS.key}<span>Password</span></button>
            <button type="button" id="logout-btn" class="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--content)] inline-flex items-center justify-center gap-1 cursor-pointer">${ICONS.logout}<span>Sign Out</span></button>
          </div>
        </div>
      </aside>

      <div class="flex-1 flex flex-col min-w-0">
        <header class="sticky top-0 z-30 bg-[var(--background)]/95 backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 py-3 no-print">
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="md:hidden w-8 h-8 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center shrink-0">
                ${ICONS.school}
              </div>
              <div class="min-w-0">
                <h1 class="text-base sm:text-lg font-semibold tracking-tight text-[var(--foreground)] truncate">${esc(activeNav.label)}</h1>
                <p class="text-xs text-[var(--muted-foreground)] truncate hidden sm:block">${meta.fullTitle} &middot; Session ${ACADEMIC_YEAR}</p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" data-theme-toggle class="p-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--content)] cursor-pointer" title="Switch light / dark theme" aria-label="Switch theme">
                ${ui.theme === 'dark' ? ICONS.sun : ICONS.moon}
              </button>
              <span class="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${meta.badgeClass}">${meta.label} Portal</span>
              <button type="button" id="change-pw-btn-mob" class="md:hidden p-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] cursor-pointer" aria-label="Change Password">${ICONS.key}</button>
              <button type="button" id="logout-btn-mob" class="md:hidden p-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] cursor-pointer" aria-label="Sign Out">${ICONS.logout}</button>
            </div>
          </div>
          <div class="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-3 pb-0.5">
            ${navButtons(true)}
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto fade-in">
          ${mainHtml}
        </main>
      </div>
    </div>
  `;
}
