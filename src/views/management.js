import { ACADEMIC_YEAR, ICONS, MONTHS, ROLE_META } from '../data/constants.js';
import { calcGrade, esc, fmtCompactPKR, fmtPKR, fmtPct, sum, todayISO, uid } from '../data/helpers.js';
import { addAudit, saveState, store } from '../data/state.js';
import { buildBarChartHtml, buildDonutChartHtml, buildLineChartHtml } from '../components/charts.js';
import { chartCard, closeModal, inputField, kpiCard, openModal, showToast, statusBadge } from '../components/ui.js';
import { getStudentSummary } from './parent.js';

export function renderManagementDashboard(user) {
  const { state, ui } = store;
  const { students, teachers } = state;

  const totalFeePaid = sum(students.flatMap(s => s.fees).filter(f => f.status === 'Paid').map(f => f.total));
  const totalFeePending = sum(students.flatMap(s => s.fees).filter(f => f.status === 'Pending').map(f => f.total));
  const totalFeeOverdue = sum(students.flatMap(s => s.fees).filter(f => f.status === 'Overdue').map(f => f.total));
  const totalFeeAll = totalFeePaid + totalFeePending + totalFeeOverdue;
  const feeRate = totalFeeAll > 0 ? (totalFeePaid / totalFeeAll) * 100 : 0;

  const totalPayrollYear = sum(teachers.flatMap(t => t.payroll).map(p => p.net));
  const totalBaseYear = sum(teachers.flatMap(t => t.payroll).map(p => p.baseSalary));
  const totalAllowYear = sum(teachers.flatMap(t => t.payroll).map(p => p.allowance));
  const totalOtYear = sum(teachers.flatMap(t => t.payroll).map(p => p.overtimePay));
  const totalIncYear = sum(teachers.flatMap(t => t.payroll).map(p => p.incentive));
  const totalDedYear = sum(teachers.flatMap(t => t.payroll).map(p => p.deduction));

  const monthlyRevenue = MONTHS.map((_, i) => sum(students.map(s => (s.fees[i] && s.fees[i].status === 'Paid' ? s.fees[i].total : 0))));
  const monthlyPayroll = MONTHS.map((_, i) => sum(teachers.map(t => (t.payroll[i] ? t.payroll[i].net : 0))));

  const stuAttTrend = MONTHS.map((_, i) => {
    const w = sum(students.map(s => (s.attendance[i] ? s.attendance[i].working : 0)));
    const p = sum(students.map(s => (s.attendance[i] ? s.attendance[i].present : 0)));
    return w > 0 ? Math.round((p / w) * 1000) / 10 : 0;
  });
  const tchAttTrend = MONTHS.map((_, i) => {
    const w = sum(teachers.map(t => (t.attendance[i] ? t.attendance[i].working : 0)));
    const p = sum(teachers.map(t => (t.attendance[i] ? t.attendance[i].present : 0)));
    return w > 0 ? Math.round((p / w) * 1000) / 10 : 0;
  });

  const avgStuAtt = stuAttTrend.length ? sum(stuAttTrend) / stuAttTrend.length : 0;

  const gradeMap = {};
  students.forEach(s => { gradeMap[s.grade] = (gradeMap[s.grade] || 0) + 1; });
  const gradeLabels = Object.keys(gradeMap).sort((a, b) => (parseInt(a.replace(/\D/g, ''), 10) || 0) - (parseInt(b.replace(/\D/g, ''), 10) || 0));
  const gradeCounts = gradeLabels.map(g => gradeMap[g]);

  const perf = { 'A+': 0, A: 0, B: 0, C: 0, 'D/F': 0 };
  students.forEach(s => {
    const avg = s.results.length ? sum(s.results.map(r => r.finalTerm)) / s.results.length : 0;
    const g = calcGrade(avg);
    if (g === 'A+') perf['A+']++;
    else if (g === 'A') perf.A++;
    else if (g === 'B') perf.B++;
    else if (g === 'C') perf.C++;
    else perf['D/F']++;
  });

  const kpis = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      ${kpiCard('Total Students', String(students.length), `Avg Attendance: ${fmtPct(avgStuAtt)}`, ICONS.users, `${gradeLabels.length} Grades`, 'soft-badge-primary')}
      ${kpiCard('Active Teachers', String(teachers.length), 'Account logins synced live', ICONS.briefcase, `${state.users.filter(u => u.active).length} Users`, 'soft-badge-success')}
      ${kpiCard('Fee Collection Rate', fmtPct(feeRate), `Collected: ${fmtPKR(totalFeePaid)}`, ICONS.wallet, `${fmtPKR(totalFeePending + totalFeeOverdue)} Due`, feeRate >= 85 ? 'soft-badge-success' : 'soft-badge-warning')}
      ${kpiCard('Annual Net Payroll', fmtPKR(totalPayrollYear), `Monthly Avg: ${fmtPKR(totalPayrollYear / 12)}`, ICONS.chartBar, `OT: ${fmtCompactPKR(totalOtYear)}`, 'soft-badge-muted')}
    </div>
  `;

  const revVsPayBar = buildBarChartHtml({
    labels: MONTHS,
    series: [
      { name: 'Fees Collected', data: monthlyRevenue, color: 'var(--success)' },
      { name: 'Net Payroll', data: monthlyPayroll, color: 'var(--chart-1)' }
    ],
    yFormat: fmtCompactPKR,
    height: 240
  });

  const feeDonut = buildDonutChartHtml({
    items: [
      { label: 'Collected (Paid)', value: totalFeePaid, color: 'var(--success)' },
      { label: 'Pending Dues', value: totalFeePending, color: 'var(--warning)' },
      { label: 'Overdue Dues', value: totalFeeOverdue, color: 'var(--error)' }
    ],
    centerLabel: 'Collected',
    centerValue: fmtPct(feeRate, 0),
    formatVal: fmtPKR
  });

  const attLine = buildLineChartHtml({
    labels: MONTHS,
    series: [
      { name: 'Students %', data: stuAttTrend, color: 'var(--chart-1)', area: true },
      { name: 'Teachers %', data: tchAttTrend, color: 'var(--chart-3)' }
    ],
    yFormat: (v) => `${Math.round(v)}%`,
    minOverride: 60,
    maxOverride: 100,
    height: 235
  });

  const enrollBar = buildBarChartHtml({
    labels: gradeLabels.map(g => g.replace('Grade ', 'G')),
    series: [{ name: 'Students', data: gradeCounts, color: 'var(--chart-2)' }],
    yFormat: (v) => Math.round(v),
    height: 235
  });

  const perfDonut = buildDonutChartHtml({
    items: [
      { label: 'Grade A+ (90%+)', value: perf['A+'], color: 'var(--success)' },
      { label: 'Grade A (80–89%)', value: perf.A, color: 'var(--chart-1)' },
      { label: 'Grade B (70–79%)', value: perf.B, color: 'var(--warning)' },
      { label: 'Grade C (60–69%)', value: perf.C, color: 'var(--chart-4)' },
      { label: 'D / F (<60%)', value: perf['D/F'], color: 'var(--error)' }
    ],
    centerLabel: 'Students',
    centerValue: String(students.length),
    formatVal: (v) => `${v} std`
  });

  const payrollDonut = buildDonutChartHtml({
    items: [
      { label: 'Base Salaries', value: totalBaseYear, color: 'var(--chart-1)' },
      { label: 'Allowances', value: totalAllowYear, color: 'var(--chart-2)' },
      { label: 'Overtime Pay', value: totalOtYear, color: 'var(--chart-3)' },
      { label: 'Incentives', value: totalIncYear, color: 'var(--success)' },
      { label: 'Deductions', value: totalDedYear, color: 'var(--error)' }
    ],
    centerLabel: 'Annual Net',
    centerValue: fmtCompactPKR(totalPayrollYear),
    formatVal: fmtPKR
  });

  if (ui.activeTab === 'overview') {
    return `
      ${kpis}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('Fee Collection vs Faculty Payroll', 'Monthly revenue collected vs total net teacher salaries (PKR)', revVsPayBar)}</div>
        <div>${chartCard('Fee Collection Status', 'School-wide annual fee breakdown', feeDonut)}</div>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('School-Wide Attendance Trend', 'Monthly attendance percentage — Students vs Teachers', attLine)}</div>
        <div>${chartCard('Academic Grade Distribution', 'Final Term average grade buckets', perfDonut)}</div>
      </div>
    `;
  }

  if (ui.activeTab === 'academic') {
    const filtered = ui.mgmtGradeFilter === 'All' ? students : students.filter(s => s.grade === ui.mgmtGradeFilter);
    return `
      ${kpis}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        ${chartCard('Enrollment by Grade', 'Total active students per class level', enrollBar)}
        ${chartCard('Academic Performance Pie', 'Distribution of students by final average grade', perfDonut)}
      </div>
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">Student Performance Snapshot</h3>
          <select id="mgmt-grade-filter" class="px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)]">
            <option value="All">All Grades</option>
            ${gradeLabels.map(g => `<option value="${esc(g)}" ${ui.mgmtGradeFilter === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
          </select>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">Student</th>
                <th class="px-4 py-2.5 font-medium">Grade</th>
                <th class="px-4 py-2.5 font-medium">Attendance</th>
                <th class="px-4 py-2.5 font-medium">Final Avg</th>
                <th class="px-4 py-2.5 font-medium">Grade</th>
                <th class="px-4 py-2.5 font-medium">Fee Balance</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => {
                const sm = getStudentSummary(s);
                return `
                  <tr class="border-b border-[var(--border)] last:border-b-0">
                    <td class="px-4 py-2.5 font-medium">${esc(s.name)} <span class="text-xs font-mono text-[var(--muted-foreground)]">${esc(s.rollNo)}</span></td>
                    <td class="px-4 py-2.5">${esc(s.grade)}-${esc(s.section)}</td>
                    <td class="px-4 py-2.5 tabular-nums">${fmtPct(sm.attPct)}</td>
                    <td class="px-4 py-2.5 tabular-nums">${fmtPct(sm.avgFinal)}</td>
                    <td class="px-4 py-2.5">${statusBadge(sm.grade)}</td>
                    <td class="px-4 py-2.5 tabular-nums">${fmtPKR(sm.feePending + sm.feeOverdue)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (ui.activeTab === 'finance') {
    const deptMap = {};
    teachers.forEach(t => {
      const net = sum(t.payroll.map(p => p.net));
      const ot = sum(t.payroll.map(p => p.overtimePay));
      const inc = sum(t.payroll.map(p => p.incentive));
      const ded = sum(t.payroll.map(p => p.deduction));
      if (!deptMap[t.department]) deptMap[t.department] = { count: 0, net: 0, ot: 0, inc: 0, ded: 0 };
      deptMap[t.department].count++;
      deptMap[t.department].net += net;
      deptMap[t.department].ot += ot;
      deptMap[t.department].inc += inc;
      deptMap[t.department].ded += ded;
    });

    return `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        ${chartCard('Fee Revenue vs Payroll Cost', 'Monthly cashflow comparison (PKR)', revVsPayBar)}
        ${chartCard('Faculty Payroll Breakdown', 'Annual composition across all teachers', payrollDonut)}
      </div>
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)]"><h3 class="text-sm font-semibold">Department Payroll Summary (${ACADEMIC_YEAR})</h3></div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">Department</th>
                <th class="px-4 py-2.5 font-medium">Teachers</th>
                <th class="px-4 py-2.5 font-medium">Overtime YTD</th>
                <th class="px-4 py-2.5 font-medium">Incentives YTD</th>
                <th class="px-4 py-2.5 font-medium">Deductions YTD</th>
                <th class="px-4 py-2.5 font-medium">Annual Net Payroll</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(deptMap).map(([dept, d]) => `
                <tr class="border-b border-[var(--border)] last:border-b-0">
                  <td class="px-4 py-2.5 font-medium">${esc(dept)}</td>
                  <td class="px-4 py-2.5 tabular-nums">${d.count}</td>
                  <td class="px-4 py-2.5 tabular-nums">${fmtPKR(d.ot)}</td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--success)]">${fmtPKR(d.inc)}</td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--error)]">-${fmtPKR(d.ded)}</td>
                  <td class="px-4 py-2.5 tabular-nums font-semibold">${fmtPKR(d.net)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  const q = ui.credSearch.trim().toLowerCase();
  const filteredUsers = state.users.filter(u => {
    const matchRole = ui.credRoleFilter === 'All' || u.role === ui.credRoleFilter;
    const matchQ = !q || u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
    return matchRole && matchQ;
  });

  return `
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-semibold">User Accounts & Role Credentials</h2>
        <p class="text-xs text-[var(--muted-foreground)] mt-0.5">Manage separate login credentials for Parents, Teachers, School Management, and KPO Operators.</p>
      </div>
      <button type="button" id="mgmt-add-staff-user-btn" class="px-3.5 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
        ${ICONS.userPlus}<span>New Admin / KPO Account</span>
      </button>
    </div>

    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
      <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <div class="relative flex-1 min-w-[200px] max-w-sm">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]">${ICONS.search}</span>
          <input id="cred-search-input" type="text" value="${esc(ui.credSearch)}" placeholder="Search username or name..." class="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          ${['All', 'parent', 'teacher', 'management', 'kpo'].map(r => `
            <button type="button" data-cred-role="${r}" class="px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${ui.credRoleFilter === r ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${r === 'All' ? 'All Roles' : ROLE_META[r].label}</button>
          `).join('')}
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
            <tr>
              <th class="px-4 py-2.5 font-medium">User</th>
              <th class="px-4 py-2.5 font-medium">Role</th>
              <th class="px-4 py-2.5 font-medium">Username</th>
              <th class="px-4 py-2.5 font-medium">Password</th>
              <th class="px-4 py-2.5 font-medium">Status</th>
              <th class="px-4 py-2.5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filteredUsers.map(u => `
              <tr class="border-b border-[var(--border)] last:border-b-0">
                <td class="px-4 py-2.5">
                  <div class="font-medium text-[var(--foreground)]">${esc(u.displayName)}</div>
                  <div class="text-xs text-[var(--muted-foreground)]">${u.linkedId ? `Linked: ${esc(u.linkedId)}` : 'System Account'}</div>
                </td>
                <td class="px-4 py-2.5"><span class="px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_META[u.role].badgeClass}">${ROLE_META[u.role].label}</span></td>
                <td class="px-4 py-2.5 font-mono text-xs">${esc(u.username)}</td>
                <td class="px-4 py-2.5 font-mono text-xs text-[var(--muted-foreground)]">${esc(u.password)}</td>
                <td class="px-4 py-2.5">${statusBadge(u.active ? 'Active' : 'Disabled')}</td>
                <td class="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                  <button type="button" data-reset-pw="${esc(u.id)}" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">Reset PW</button>
                  ${u.id !== user.id ? `<button type="button" data-toggle-user="${esc(u.id)}" class="text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer">${u.active ? 'Disable' : 'Enable'}</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function wireManagementEvents(render) {
  const { state, ui } = store;

  const mgFilter = document.getElementById('mgmt-grade-filter');
  if (mgFilter) mgFilter.addEventListener('change', () => { ui.mgmtGradeFilter = mgFilter.value; render(); });

  const credSearch = document.getElementById('cred-search-input');
  if (credSearch) {
    credSearch.addEventListener('input', () => {
      ui.credSearch = credSearch.value;
      const pos = credSearch.selectionStart;
      render();
      const el = document.getElementById('cred-search-input');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }

  document.querySelectorAll('[data-cred-role]').forEach(btn => {
    btn.addEventListener('click', () => { ui.credRoleFilter = btn.getAttribute('data-cred-role'); render(); });
  });

  document.querySelectorAll('[data-toggle-user]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = state.users.find(u => u.id === btn.getAttribute('data-toggle-user'));
      if (!target) return;
      target.active = !target.active;
      addAudit('Account Status', `${target.active ? 'Enabled' : 'Disabled'} account ${target.username}`);
      saveState();
      showToast(`${target.username} ${target.active ? 'enabled' : 'disabled'}`);
      render();
    });
  });

  document.querySelectorAll('[data-reset-pw]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = state.users.find(u => u.id === btn.getAttribute('data-reset-pw'));
      if (!target) return;
      openModal(`Reset Password: ${target.username}`, `
        <form id="reset-pw-form" class="space-y-4">
          ${inputField('rp-new', 'New Password', '', 'text', 'Min 6 characters', true)}
          <div class="flex justify-end gap-2">
            <button type="button" id="rp-cancel" class="px-3 py-1.5 rounded-lg bg-[var(--content)] text-xs font-medium cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium cursor-pointer">Save Password</button>
          </div>
        </form>
      `, 'max-w-sm');
      document.getElementById('rp-cancel').addEventListener('click', closeModal);
      document.getElementById('reset-pw-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const np = document.getElementById('rp-new').value.trim();
        if (np.length < 6) return showToast('Password must be at least 6 characters', 'error');
        target.password = np;
        addAudit('Password Reset', `Admin reset password for ${target.username}`);
        saveState();
        closeModal();
        showToast(`Password reset for ${target.username}`);
        render();
      });
    });
  });

  const addStaffBtn = document.getElementById('mgmt-add-staff-user-btn');
  if (addStaffBtn) {
    addStaffBtn.addEventListener('click', () => {
      openModal('Create Management / KPO Account', `
        <form id="new-staff-form" class="space-y-3.5">
          <div>
            <label class="block text-xs font-medium mb-1">Portal Role</label>
            <select id="ns-role" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
              <option value="kpo">KPO (Data Entry Operator)</option>
              <option value="management">School Management (Admin)</option>
            </select>
          </div>
          ${inputField('ns-name', 'Full Name & Title *', '', 'text', 'e.g. Usman Tariq (KPO Officer)', true)}
          ${inputField('ns-user', 'Username *', '', 'text', 'e.g. kpo.usman', true)}
          ${inputField('ns-pass', 'Password *', 'Access@123', 'text', 'Min 6 chars', true)}
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" id="ns-cancel" class="px-3.5 py-2 rounded-lg bg-[var(--content)] text-xs font-medium cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium cursor-pointer">Create Account</button>
          </div>
        </form>
      `, 'max-w-md');
      document.getElementById('ns-cancel').addEventListener('click', closeModal);
      document.getElementById('new-staff-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const role = document.getElementById('ns-role').value;
        const displayName = document.getElementById('ns-name').value.trim();
        const username = document.getElementById('ns-user').value.trim().toLowerCase();
        const password = document.getElementById('ns-pass').value;
        if (state.users.some(u => u.username.toLowerCase() === username)) return showToast('Username already exists', 'error');
        if (password.length < 6) return showToast('Password must be at least 6 characters', 'error');
        state.users.push({ id: uid('USR'), username, password, role, displayName, linkedId: null, active: true, createdAt: todayISO() });
        addAudit('Account Created', `Created ${ROLE_META[role].label} login: ${username}`);
        saveState();
        closeModal();
        showToast(`Created account ${username}`);
        render();
      });
    });
  }
}
