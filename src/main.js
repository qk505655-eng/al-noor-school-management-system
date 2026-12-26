import './styles.css';
import { ROLE_META } from './data/constants.js';
import { esc } from './data/helpers.js';
import { addAudit, getCurrentUser, initTheme, saveSession, saveState, store, toggleTheme } from './data/state.js';
import { bindChartTooltips, hideTooltip } from './components/charts.js';
import { closeModal, inputField, openModal, showToast } from './components/ui.js';
import { renderLoginView, wireLoginEvents } from './views/login.js';
import { renderShell } from './views/shell.js';
import { renderParentDashboard, wireParentEvents } from './views/parent.js';
import { renderTeacherDashboard, wireTeacherEvents } from './views/teacher.js';
import { renderManagementDashboard, wireManagementEvents } from './views/management.js';
import { renderKpoDashboard, wireKpoEvents } from './views/kpo.js';

function wireCommonShellEvents(user) {
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => { toggleTheme(); render(); });
  });

  document.querySelectorAll('[data-nav-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.ui.activeTab = btn.getAttribute('data-nav-tab');
      hideTooltip();
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });

  const doLogout = () => {
    store.session = null;
    saveSession();
    store.ui.loginRole = user.role;
    store.ui.loginError = '';
    hideTooltip();
    render();
  };
  document.getElementById('logout-btn')?.addEventListener('click', doLogout);
  document.getElementById('logout-btn-mob')?.addEventListener('click', doLogout);

  const openChangePw = () => {
    openModal('Change Account Password', `
      <form id="modal-pw-form" class="space-y-4">
        <div class="text-xs text-[var(--muted-foreground)]">Account: <strong class="font-mono text-[var(--foreground)]">${esc(user.username)}</strong> (${ROLE_META[user.role].label})</div>
        ${inputField('cp-old', 'Current Password', '', 'password', 'Enter current password', true)}
        ${inputField('cp-new', 'New Password (min 6 chars)', '', 'password', 'Enter new password', true)}
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" id="cp-cancel" class="px-3.5 py-2 rounded-lg bg-[var(--content)] text-xs font-medium cursor-pointer">Cancel</button>
          <button type="submit" class="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium cursor-pointer">Update Password</button>
        </div>
      </form>
    `, 'max-w-md');
    document.getElementById('cp-cancel').addEventListener('click', closeModal);
    document.getElementById('modal-pw-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const oldPw = document.getElementById('cp-old').value;
      const newPw = document.getElementById('cp-new').value;
      if (oldPw !== user.password) return showToast('Current password is incorrect', 'error');
      if (newPw.length < 6) return showToast('Password must be at least 6 characters', 'error');
      user.password = newPw;
      addAudit('Password Changed', `User ${user.username} updated password.`);
      saveState();
      closeModal();
      showToast('Password updated successfully');
    });
  };
  document.getElementById('change-pw-btn')?.addEventListener('click', openChangePw);
  document.getElementById('change-pw-btn-mob')?.addEventListener('click', openChangePw);
}

export function render() {
  const app = document.getElementById('app');
  const user = getCurrentUser();
  hideTooltip();

  if (!user) {
    app.innerHTML = renderLoginView();
    wireLoginEvents(render);
    return;
  }

  let mainHtml = '';
  if (user.role === 'parent') mainHtml = renderParentDashboard(user);
  else if (user.role === 'teacher') mainHtml = renderTeacherDashboard(user);
  else if (user.role === 'management') mainHtml = renderManagementDashboard(user);
  else mainHtml = renderKpoDashboard();

  app.innerHTML = renderShell(user, mainHtml);
  wireCommonShellEvents(user);

  if (user.role === 'parent') wireParentEvents(render);
  else if (user.role === 'teacher') wireTeacherEvents(render);
  else if (user.role === 'management') wireManagementEvents(render);
  else wireKpoEvents(render);

  bindChartTooltips(app);
}

initTheme();
render();
