import { STORAGE_KEY, SESSION_KEY, THEME_KEY, CURRENT_MONTH_IDX } from './constants.js';
import { uid } from './helpers.js';
import { buildSeedData } from './seed.js';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.students) && Array.isArray(parsed.teachers) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {}
  const seed = buildSeedData();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(seed)); } catch {}
  return seed;
}

export const store = {
  state: loadState(),
  session: null,
  ui: {
    loginRole: 'parent',
    loginError: '',
    showPassword: false,
    activeTab: 'overview',
    theme: 'light',
    teacherMonthIdx: CURRENT_MONTH_IDX,
    parentResultTerm: 'All',
    parentFeeFilter: 'All',
    mgmtGradeFilter: 'All',
    credSearch: '',
    credRoleFilter: 'All',
    kpoStudentSearch: '',
    kpoTeacherSearch: '',
    kpoFeedType: 'student',
    kpoEditingStudentId: null,
    kpoEditingTeacherId: null,
    kpoFeedStudentId: '',
    kpoFeedTeacherId: '',
    kpoFeedMonthIdx: CURRENT_MONTH_IDX,
    kpoLastCreatedCred: null
  }
};

function initSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const sess = JSON.parse(raw);
      const user = store.state.users.find(u => u.id === sess.userId && u.active);
      if (user) store.session = { userId: user.id };
    }
  } catch {}
}

export function initTheme() {
  let theme = 'light';
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      theme = saved;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      theme = 'dark';
    }
  } catch {}
  applyTheme(theme);
}

export function applyTheme(theme) {
  store.ui.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', store.ui.theme === 'dark');
  try { localStorage.setItem(THEME_KEY, store.ui.theme); } catch {}
}

export function toggleTheme() {
  applyTheme(store.ui.theme === 'dark' ? 'light' : 'dark');
}

export function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state)); } catch {}
}

export function resetState() {
  store.state = buildSeedData();
  saveState();
}

export function saveSession() {
  try {
    if (store.session) localStorage.setItem(SESSION_KEY, JSON.stringify(store.session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
}

export function getCurrentUser() {
  if (!store.session) return null;
  return store.state.users.find(u => u.id === store.session.userId) || null;
}

export function addAudit(action, detail) {
  const user = getCurrentUser();
  const now = new Date();
  const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  store.state.auditLog.unshift({
    id: uid('LOG'),
    timestamp: ts,
    actor: user ? user.username : 'system',
    action,
    detail
  });
  if (store.state.auditLog.length > 60) store.state.auditLog.length = 60;
}

export function getDefaultTab(role) {
  return role === 'kpo' ? 'student_reg' : 'overview';
}

export function nextStudentId() {
  const nums = store.state.students.map(s => parseInt((s.id || '').replace(/\D/g, ''), 10) || 1000);
  return `STU-${Math.max(1000, ...nums) + 1}`;
}

export function nextTeacherId() {
  const nums = store.state.teachers.map(t => parseInt((t.id || '').replace(/\D/g, ''), 10) || 200);
  return `TCH-${Math.max(200, ...nums) + 1}`;
}

initSession();
