import { ACADEMIC_YEAR, CURRENT_MONTH_IDX, ICONS, MONTHS, SCHOOL_NAME } from '../data/constants.js';
import { esc, fmtCompactPKR, fmtPKR, fmtPct, sum } from '../data/helpers.js';
import { store } from '../data/state.js';
import { buildBarChartHtml, buildDonutChartHtml, buildLineChartHtml } from '../components/charts.js';
import { chartCard, kpiCard, openModal, statusBadge } from '../components/ui.js';

function getTeacherSummary(teacher, monthIdx) {
  const att = teacher.attendance || [];
  const totalWork = sum(att.map(a => a.working));
  const totalPresent = sum(att.map(a => a.present));
  const totalLeave = sum(att.map(a => a.leave));
  const totalAbsent = sum(att.map(a => a.absent));
  const totalLate = sum(att.map(a => a.late));
  const attPct = totalWork > 0 ? (totalPresent / totalWork) * 100 : 0;

  const pay = teacher.payroll || [];
  const sel = monthIdx >= 0 && pay[monthIdx] ? pay[monthIdx] : null;
  const yearOtHours = sum(pay.map(p => p.otHours));
  const yearNet = sum(pay.map(p => p.net));

  return { totalWork, totalPresent, totalLeave, totalAbsent, totalLate, attPct, sel, yearOtHours, yearNet };
}

export function renderTeacherDashboard(user) {
  const { state, ui } = store;
  const teacher = state.teachers.find(t => t.id === user.linkedId) || state.teachers[0];
  if (!teacher) {
    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">No teacher record linked to this account. Please contact KPO.</div>`;
  }
  const tm = getTeacherSummary(teacher, ui.teacherMonthIdx);
  const sel = tm.sel || teacher.payroll[CURRENT_MONTH_IDX];
  const monthOptions = MONTHS.map((m, i) => `<option value="${i}" ${ui.teacherMonthIdx === i ? 'selected' : ''}>${m} ${ACADEMIC_YEAR}</option>`).join('');

  const banner = `
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-11 h-11 rounded-full soft-badge-success flex items-center justify-center font-semibold text-base shrink-0">
          ${esc(teacher.name.split(' ').map(w => w[0]).slice(0, 2).join(''))}
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-base font-semibold text-[var(--foreground)]">${esc(teacher.name)}</h2>
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-[var(--content)] text-[var(--muted-foreground)]">${esc(teacher.id)}</span>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] mt-0.5">
            ${esc(teacher.designation)} &middot; ${esc(teacher.department)} &middot; Subjects: ${esc(teacher.subjects)}
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <label for="teacher-month-sel" class="text-xs text-[var(--muted-foreground)]">Period:</label>
        <select id="teacher-month-sel" class="px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs font-medium text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
          ${monthOptions}
        </select>
        <button type="button" data-view-payslip="${esc(teacher.id)}|${ui.teacherMonthIdx}" class="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
          ${ICONS.printer}<span>Payslip</span>
        </button>
      </div>
    </div>
  `;

  const kpis = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      ${kpiCard('Yearly Attendance', fmtPct(tm.attPct), `${tm.totalPresent} present / ${tm.totalWork} working days`, ICONS.calendar, `${tm.totalLate} Late`, tm.attPct >= 92 ? 'soft-badge-success' : 'soft-badge-warning')}
      ${kpiCard(`Net Salary (${sel.month})`, fmtPKR(sel.net), `Base: ${fmtPKR(sel.baseSalary)} + Allow.`, ICONS.wallet, sel.status, sel.status === 'Disbursed' ? 'soft-badge-success' : 'soft-badge-warning')}
      ${kpiCard(`Overtime (${sel.month})`, fmtPKR(sel.overtimePay), `${sel.otHours} hrs @ ${fmtPKR(sel.otRate)}/hr`, ICONS.clock, `${tm.yearOtHours} hrs YTD`, 'soft-badge-primary')}
      ${kpiCard(`Incentive / Ded. (${sel.month})`, fmtPKR(sel.incentive - sel.deduction), `+${fmtPKR(sel.incentive)} / -${fmtPKR(sel.deduction)}`, ICONS.award, sel.incentive >= sel.deduction ? 'Net +' : 'Net -', sel.incentive >= sel.deduction ? 'soft-badge-success' : 'soft-badge-error')}
    </div>
  `;

  const attBar = buildBarChartHtml({
    labels: teacher.attendance.map(a => a.month),
    series: [
      { name: 'Present', data: teacher.attendance.map(a => a.present), color: 'var(--success)' },
      { name: 'Leave', data: teacher.attendance.map(a => a.leave), color: 'var(--warning)' },
      { name: 'Absent', data: teacher.attendance.map(a => a.absent), color: 'var(--error)' }
    ],
    stacked: true,
    yFormat: (v) => Math.round(v),
    height: 235
  });

  const attDonut = buildDonutChartHtml({
    items: [
      { label: 'Present Days', value: tm.totalPresent, color: 'var(--success)' },
      { label: 'Leaves', value: tm.totalLeave, color: 'var(--warning)' },
      { label: 'Absents', value: tm.totalAbsent, color: 'var(--error)' }
    ],
    centerLabel: 'Attendance',
    centerValue: fmtPct(tm.attPct, 0),
    formatVal: (v) => `${v} days`
  });

  const salDonut = buildDonutChartHtml({
    items: [
      { label: 'Base Salary', value: sel.baseSalary, color: 'var(--chart-1)' },
      { label: 'Allowances', value: sel.allowance, color: 'var(--chart-2)' },
      { label: 'Overtime Pay', value: sel.overtimePay, color: 'var(--chart-3)' },
      { label: 'Incentives', value: sel.incentive, color: 'var(--success)' },
      { label: 'Deductions', value: sel.deduction, color: 'var(--error)' }
    ],
    centerLabel: `${sel.month} Net`,
    centerValue: fmtCompactPKR(sel.net),
    formatVal: fmtPKR
  });

  const earningsLine = buildLineChartHtml({
    labels: teacher.payroll.map(p => p.month),
    series: [
      { name: 'Gross Earnings', data: teacher.payroll.map(p => p.gross), color: 'var(--chart-1)', area: true },
      { name: 'Net Payable', data: teacher.payroll.map(p => p.net), color: 'var(--success)' }
    ],
    yFormat: fmtCompactPKR,
    minOverride: 0,
    height: 235
  });

  const otBar = buildBarChartHtml({
    labels: teacher.payroll.map(p => p.month),
    series: [{ name: 'Overtime Pay', data: teacher.payroll.map(p => p.overtimePay), color: 'var(--chart-3)' }],
    yFormat: fmtCompactPKR,
    height: 230
  });

  const incDedBar = buildBarChartHtml({
    labels: teacher.payroll.map(p => p.month),
    series: [
      { name: 'Incentives', data: teacher.payroll.map(p => p.incentive), color: 'var(--success)' },
      { name: 'Deductions', data: teacher.payroll.map(p => p.deduction), color: 'var(--error)' }
    ],
    yFormat: fmtCompactPKR,
    height: 235
  });

  if (ui.activeTab === 'overview') {
    return `
      ${banner}
      ${kpis}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('Monthly Earnings Trend', 'Gross earnings vs net take-home salary (PKR)', earningsLine)}</div>
        <div>${chartCard(`Salary Composition (${sel.month})`, 'Base, allowances, overtime, incentives & deductions', salDonut)}</div>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div>${chartCard('Attendance Breakdown', 'Annual present, leave & absent ratio', attDonut)}</div>
        <div class="xl:col-span-2">${chartCard('Incentives vs Deductions', 'Monthly bonuses compared to tax, EOBI & penalties', incDedBar)}</div>
      </div>
    `;
  }

  if (ui.activeTab === 'attendance') {
    return `
      ${banner}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('Monthly Attendance Chart', 'Faculty attendance across all months', attBar)}</div>
        <div>${chartCard('Attendance Share', 'Full year summary', attDonut)}</div>
      </div>
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)]"><h3 class="text-sm font-semibold">Attendance History</h3></div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">Month</th>
                <th class="px-4 py-2.5 font-medium">Working</th>
                <th class="px-4 py-2.5 font-medium">Present</th>
                <th class="px-4 py-2.5 font-medium">Leave</th>
                <th class="px-4 py-2.5 font-medium">Absent</th>
                <th class="px-4 py-2.5 font-medium">Late</th>
                <th class="px-4 py-2.5 font-medium">Percentage</th>
              </tr>
            </thead>
            <tbody>
              ${teacher.attendance.map(a => `
                <tr class="border-b border-[var(--border)] last:border-b-0">
                  <td class="px-4 py-2.5 font-medium">${esc(a.month)} ${ACADEMIC_YEAR}</td>
                  <td class="px-4 py-2.5 tabular-nums">${a.working}</td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--success)] font-medium">${a.present}</td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--warning)]">${a.leave}</td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--error)]">${a.absent}</td>
                  <td class="px-4 py-2.5 tabular-nums">${a.late}</td>
                  <td class="px-4 py-2.5 tabular-nums font-medium">${fmtPct(a.working ? (a.present / a.working) * 100 : 0)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (ui.activeTab === 'salary') {
    return `
      ${banner}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('Annual Gross vs Net Salary', 'Full year compensation trajectory', earningsLine)}</div>
        <div>${chartCard(`${sel.month} Payslip Split`, 'Breakdown of selected month', salDonut)}</div>
      </div>
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">Monthly Salary Ledger</h3>
          <span class="text-xs text-[var(--muted-foreground)]">Annual Net Paid: <strong class="text-[var(--foreground)] tabular-nums">${fmtPKR(tm.yearNet)}</strong></span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">Month</th>
                <th class="px-4 py-2.5 font-medium">Base + Allow.</th>
                <th class="px-4 py-2.5 font-medium">Overtime</th>
                <th class="px-4 py-2.5 font-medium">Incentives</th>
                <th class="px-4 py-2.5 font-medium">Deductions</th>
                <th class="px-4 py-2.5 font-medium">Net Salary</th>
                <th class="px-4 py-2.5 font-medium">Status</th>
                <th class="px-4 py-2.5 font-medium text-right">Slip</th>
              </tr>
            </thead>
            <tbody>
              ${teacher.payroll.map((p, idx) => `
                <tr class="border-b border-[var(--border)] last:border-b-0 ${idx === ui.teacherMonthIdx ? 'bg-[var(--content)]/60' : ''}">
                  <td class="px-4 py-2.5 font-medium">${esc(p.month)} ${ACADEMIC_YEAR}</td>
                  <td class="px-4 py-2.5 tabular-nums">${fmtPKR(p.baseSalary + p.allowance)}</td>
                  <td class="px-4 py-2.5 tabular-nums">${fmtPKR(p.overtimePay)} <span class="text-xs text-[var(--muted-foreground)]">(${p.otHours}h)</span></td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--success)]">+${fmtPKR(p.incentive)}</td>
                  <td class="px-4 py-2.5 tabular-nums text-[var(--error)]">-${fmtPKR(p.deduction)}</td>
                  <td class="px-4 py-2.5 tabular-nums font-semibold">${fmtPKR(p.net)}</td>
                  <td class="px-4 py-2.5">${statusBadge(p.status)}</td>
                  <td class="px-4 py-2.5 text-right">
                    <button type="button" data-view-payslip="${esc(teacher.id)}|${idx}" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">View</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  return `
    ${banner}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      ${chartCard('Monthly Overtime Earnings', `Hourly rate: ${fmtPKR(teacher.otRate)}/hr · Total YTD: ${tm.yearOtHours} hrs`, otBar)}
      ${chartCard('Incentives vs Deductions', 'Performance bonuses vs taxes & late deductions', incDedBar)}
    </div>
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
      <div class="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
        <h3 class="text-sm font-semibold">Itemized Adjustments — ${esc(sel.month)} ${ACADEMIC_YEAR}</h3>
        <span class="text-xs text-[var(--muted-foreground)]">Net Adjustment: <strong class="tabular-nums text-[var(--foreground)]">${fmtPKR(sel.overtimePay + sel.incentive - sel.deduction)}</strong></span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
        <div class="p-4 space-y-2.5">
          <div class="text-xs font-semibold text-[var(--success)] uppercase tracking-wide">Additions (Overtime & Incentives)</div>
          <div class="flex justify-between text-sm"><span>Overtime (${sel.otHours} hrs &times; ${fmtPKR(sel.otRate)})</span><span class="tabular-nums font-medium">${fmtPKR(sel.overtimePay)}</span></div>
          <div class="flex justify-between text-sm"><span>Performance Bonus</span><span class="tabular-nums font-medium">${fmtPKR(sel.perfBonus)}</span></div>
          <div class="flex justify-between text-sm"><span>Exam Duty Allowance</span><span class="tabular-nums font-medium">${fmtPKR(sel.examDuty)}</span></div>
          <div class="flex justify-between text-sm"><span>Extra Class Incentive</span><span class="tabular-nums font-medium">${fmtPKR(sel.extraClass)}</span></div>
          <div class="pt-2 border-t border-[var(--border)] flex justify-between text-sm font-semibold">
            <span>Total Additions</span>
            <span class="tabular-nums text-[var(--success)]">+${fmtPKR(sel.overtimePay + sel.incentive)}</span>
          </div>
        </div>
        <div class="p-4 space-y-2.5">
          <div class="text-xs font-semibold text-[var(--error)] uppercase tracking-wide">Deductions</div>
          <div class="flex justify-between text-sm"><span>Income Tax (4% base)</span><span class="tabular-nums font-medium">${fmtPKR(sel.tax)}</span></div>
          <div class="flex justify-between text-sm"><span>EOBI / Provident Fund</span><span class="tabular-nums font-medium">${fmtPKR(sel.eobi)}</span></div>
          <div class="flex justify-between text-sm"><span>Late Arrival Penalty</span><span class="tabular-nums font-medium">${fmtPKR(sel.lateDed)}</span></div>
          <div class="flex justify-between text-sm"><span>Unpaid Leave Deduction</span><span class="tabular-nums font-medium">${fmtPKR(sel.unpaidDed)}</span></div>
          <div class="pt-2 border-t border-[var(--border)] flex justify-between text-sm font-semibold">
            <span>Total Deductions</span>
            <span class="tabular-nums text-[var(--error)]">-${fmtPKR(sel.deduction)}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function wireTeacherEvents(render) {
  const tMonthSel = document.getElementById('teacher-month-sel');
  if (tMonthSel) {
    tMonthSel.addEventListener('change', () => {
      store.ui.teacherMonthIdx = Number(tMonthSel.value);
      render();
    });
  }

  document.querySelectorAll('[data-view-payslip]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [tid, idxStr] = btn.getAttribute('data-view-payslip').split('|');
      const t = store.state.teachers.find(x => x.id === tid);
      const p = t && t.payroll[Number(idxStr)];
      if (!p) return;
      openModal(`Salary Payslip — ${p.month} ${ACADEMIC_YEAR}`, `
        <div class="space-y-4">
          <div class="flex justify-between items-start border-b border-[var(--border)] pb-3">
            <div>
              <div class="font-semibold text-sm">${SCHOOL_NAME}</div>
              <div class="text-xs text-[var(--muted-foreground)]">${esc(t.name)} &middot; ${esc(t.id)}</div>
            </div>
            ${statusBadge(p.status)}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div class="border border-[var(--border)] rounded-xl p-3 space-y-1.5">
              <div class="text-xs font-semibold text-[var(--success)]">Earnings</div>
              <div class="flex justify-between text-xs"><span>Base Salary</span><span class="tabular-nums">${fmtPKR(p.baseSalary)}</span></div>
              <div class="flex justify-between text-xs"><span>Allowances</span><span class="tabular-nums">${fmtPKR(p.allowance)}</span></div>
              <div class="flex justify-between text-xs"><span>Overtime (${p.otHours}h)</span><span class="tabular-nums">${fmtPKR(p.overtimePay)}</span></div>
              <div class="flex justify-between text-xs"><span>Incentives</span><span class="tabular-nums">${fmtPKR(p.incentive)}</span></div>
              <div class="flex justify-between text-xs font-semibold pt-1 border-t border-[var(--border)]"><span>Gross Pay</span><span class="tabular-nums">${fmtPKR(p.gross)}</span></div>
            </div>
            <div class="border border-[var(--border)] rounded-xl p-3 space-y-1.5">
              <div class="text-xs font-semibold text-[var(--error)]">Deductions</div>
              <div class="flex justify-between text-xs"><span>Income Tax</span><span class="tabular-nums">${fmtPKR(p.tax)}</span></div>
              <div class="flex justify-between text-xs"><span>EOBI / PF</span><span class="tabular-nums">${fmtPKR(p.eobi)}</span></div>
              <div class="flex justify-between text-xs"><span>Late Penalty</span><span class="tabular-nums">${fmtPKR(p.lateDed)}</span></div>
              <div class="flex justify-between text-xs"><span>Unpaid Leave</span><span class="tabular-nums">${fmtPKR(p.unpaidDed)}</span></div>
              <div class="flex justify-between text-xs font-semibold pt-1 border-t border-[var(--border)]"><span>Total Ded.</span><span class="tabular-nums">-${fmtPKR(p.deduction)}</span></div>
            </div>
          </div>
          <div class="bg-[var(--content)] rounded-xl px-4 py-3 flex justify-between items-center font-semibold">
            <span class="text-sm">Net Payable Salary</span>
            <span class="text-lg tabular-nums text-[var(--foreground)]">${fmtPKR(p.net)}</span>
          </div>
          <div class="flex justify-end">
            <button type="button" onclick="window.print()" class="px-3.5 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">${ICONS.printer}<span>Print Payslip</span></button>
          </div>
        </div>
      `, 'max-w-lg');
    });
  });
}
