import { ACADEMIC_YEAR, ICONS, SCHOOL_NAME } from '../data/constants.js';
import { calcGrade, esc, fmtCompactPKR, fmtPKR, fmtPct, sum } from '../data/helpers.js';
import { store } from '../data/state.js';
import { buildBarChartHtml, buildDonutChartHtml } from '../components/charts.js';
import { chartCard, kpiCard, openModal, statusBadge } from '../components/ui.js';

export function getStudentSummary(student) {
  const att = student.attendance || [];
  const totalWork = sum(att.map(a => a.working));
  const totalPresent = sum(att.map(a => a.present));
  const totalAbsent = sum(att.map(a => a.absent));
  const totalLeave = sum(att.map(a => a.leave));
  const totalLate = sum(att.map(a => a.late));
  const attPct = totalWork > 0 ? (totalPresent / totalWork) * 100 : 0;

  const fees = student.fees || [];
  const feePaid = sum(fees.filter(f => f.status === 'Paid').map(f => f.total));
  const feePending = sum(fees.filter(f => f.status === 'Pending').map(f => f.total));
  const feeOverdue = sum(fees.filter(f => f.status === 'Overdue').map(f => f.total));
  const feeTotal = feePaid + feePending + feeOverdue;

  const res = student.results || [];
  const avgMid = res.length ? sum(res.map(r => r.midTerm)) / res.length : 0;
  const avgFinal = res.length ? sum(res.map(r => r.finalTerm)) / res.length : 0;
  const grade = calcGrade(avgFinal);
  const passed = res.filter(r => r.finalTerm >= 50).length;

  return { totalWork, totalPresent, totalAbsent, totalLeave, totalLate, attPct, feePaid, feePending, feeOverdue, feeTotal, avgMid, avgFinal, grade, passed, subjectCount: res.length };
}

export function renderParentDashboard(user) {
  const { state, ui } = store;
  const student = state.students.find(s => s.id === user.linkedId) || state.students[0];
  if (!student) {
    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-8 text-center text-sm text-[var(--muted-foreground)]">No student record is linked to this parent account yet. Please contact the KPO office.</div>`;
  }
  const sm = getStudentSummary(student);

  const profileBanner = `
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-11 h-11 rounded-full soft-badge-primary flex items-center justify-center font-semibold text-base shrink-0">
          ${esc(student.name.split(' ').map(w => w[0]).slice(0, 2).join(''))}
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-base font-semibold text-[var(--foreground)]">${esc(student.name)}</h2>
            <span class="text-xs font-mono px-2 py-0.5 rounded bg-[var(--content)] text-[var(--muted-foreground)]">${esc(student.rollNo)}</span>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] mt-0.5">
            ${esc(student.grade)} &ndash; Section ${esc(student.section)} &middot; Guardian: ${esc(student.fatherName)} &middot; Class Teacher: ${esc(student.classTeacher)}
          </p>
        </div>
      </div>
      <div class="text-xs text-[var(--muted-foreground)] text-right">
        <div>Student ID: <span class="font-mono text-[var(--foreground)]">${esc(student.id)}</span></div>
        <div class="mt-0.5">Monthly Tuition: <strong class="text-[var(--foreground)] tabular-nums">${fmtPKR(student.tuition)}</strong></div>
      </div>
    </div>
  `;

  const kpis = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      ${kpiCard('Yearly Attendance', fmtPct(sm.attPct), `${sm.totalPresent} present / ${sm.totalWork} working days`, ICONS.calendar, sm.attPct >= 90 ? 'On Track' : 'Monitor', sm.attPct >= 90 ? 'soft-badge-success' : 'soft-badge-warning')}
      ${kpiCard('Fees Paid (2026)', fmtPKR(sm.feePaid), `Balance due: ${fmtPKR(sm.feePending + sm.feeOverdue)}`, ICONS.wallet, sm.feeOverdue > 0 ? 'Overdue' : sm.feePending > 0 ? 'Pending' : 'Cleared', sm.feeOverdue > 0 ? 'soft-badge-error' : sm.feePending > 0 ? 'soft-badge-warning' : 'soft-badge-success')}
      ${kpiCard('Final Term Average', fmtPct(sm.avgFinal), `Mid-Term Avg: ${fmtPct(sm.avgMid)}`, ICONS.award, `Grade ${sm.grade}`, sm.avgFinal >= 80 ? 'soft-badge-success' : 'soft-badge-warning')}
      ${kpiCard('Subjects Passed', `${sm.passed} / ${sm.subjectCount}`, `${sm.totalLate} late arrivals recorded`, ICONS.check, sm.passed === sm.subjectCount ? 'All Clear' : 'Review', 'soft-badge-primary')}
    </div>
  `;

  const attBarHtml = buildBarChartHtml({
    labels: student.attendance.map(a => a.month),
    series: [
      { name: 'Present', data: student.attendance.map(a => a.present), color: 'var(--success)' },
      { name: 'Leave', data: student.attendance.map(a => a.leave), color: 'var(--warning)' },
      { name: 'Absent', data: student.attendance.map(a => a.absent), color: 'var(--error)' }
    ],
    stacked: true,
    yFormat: (v) => Math.round(v),
    height: 235
  });

  const attDonutHtml = buildDonutChartHtml({
    items: [
      { label: 'Present Days', value: sm.totalPresent, color: 'var(--success)' },
      { label: 'Excused Leave', value: sm.totalLeave, color: 'var(--warning)' },
      { label: 'Absent Days', value: sm.totalAbsent, color: 'var(--error)' }
    ],
    centerLabel: 'Attendance',
    centerValue: fmtPct(sm.attPct, 0),
    formatVal: (v) => `${v} days`
  });

  const feeDonutHtml = buildDonutChartHtml({
    items: [
      { label: 'Paid Fees', value: sm.feePaid, color: 'var(--success)' },
      { label: 'Pending Challans', value: sm.feePending, color: 'var(--warning)' },
      { label: 'Overdue Fees', value: sm.feeOverdue, color: 'var(--error)' }
    ],
    centerLabel: 'Total Fees',
    centerValue: fmtCompactPKR(sm.feeTotal),
    formatVal: fmtPKR
  });

  const resultBarHtml = buildBarChartHtml({
    labels: student.results.map(r => (r.subject.length > 10 ? r.subject.slice(0, 9) + '.' : r.subject)),
    series: [
      { name: 'Mid-Term', data: student.results.map(r => r.midTerm), color: 'var(--chart-2)' },
      { name: 'Final Term', data: student.results.map(r => r.finalTerm), color: 'var(--chart-1)' }
    ],
    yFormat: (v) => `${Math.round(v)}`,
    maxOverride: 100,
    height: 235
  });

  if (ui.activeTab === 'overview') {
    return `
      ${profileBanner}
      ${kpis}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('Monthly Attendance Overview', 'Present, leave, and absent days from Jan to Dec', attBarHtml)}</div>
        <div>${chartCard('Attendance Breakdown', 'Share of total school days in 2026', attDonutHtml)}</div>
      </div>
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div>${chartCard('Fee Payment Status', 'Annual tuition, lab, exam & transport', feeDonutHtml)}</div>
        <div class="xl:col-span-2">${chartCard('Subject-Wise Results Comparison', 'Mid-Term vs Final Term marks (out of 100)', resultBarHtml)}</div>
      </div>
    `;
  }

  if (ui.activeTab === 'attendance') {
    const rows = student.attendance.map(a => {
      const pct = a.working > 0 ? (a.present / a.working) * 100 : 0;
      return `
        <tr class="border-b border-[var(--border)] last:border-b-0">
          <td class="px-4 py-2.5 font-medium text-[var(--foreground)]">${esc(a.month)} ${ACADEMIC_YEAR}</td>
          <td class="px-4 py-2.5 tabular-nums">${a.working}</td>
          <td class="px-4 py-2.5 tabular-nums text-[var(--success)] font-medium">${a.present}</td>
          <td class="px-4 py-2.5 tabular-nums text-[var(--warning)]">${a.leave}</td>
          <td class="px-4 py-2.5 tabular-nums text-[var(--error)]">${a.absent}</td>
          <td class="px-4 py-2.5 tabular-nums">${a.late}</td>
          <td class="px-4 py-2.5 tabular-nums font-medium">${fmtPct(pct)}</td>
        </tr>
      `;
    }).join('');

    return `
      ${profileBanner}
      <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div class="xl:col-span-2">${chartCard('Student Monthly Attendance Chart', 'Working day attendance trend across all months', attBarHtml)}</div>
        <div>${chartCard('Attendance Distribution', 'Present vs Leave vs Absent', attDonutHtml)}</div>
      </div>
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
          <h3 class="text-sm font-semibold">Monthly Attendance Ledger</h3>
          <span class="text-xs text-[var(--muted-foreground)]">Overall: <strong class="text-[var(--foreground)]">${fmtPct(sm.attPct)}</strong></span>
        </div>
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
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (ui.activeTab === 'fees') {
    const tuitionTot = sum(student.fees.map(f => f.tuition));
    const labTot = sum(student.fees.map(f => f.lab));
    const examTot = sum(student.fees.map(f => f.exam));
    const transTot = sum(student.fees.map(f => f.transport));

    const feeCompDonut = buildDonutChartHtml({
      items: [
        { label: 'Tuition Fee', value: tuitionTot, color: 'var(--chart-1)' },
        { label: 'Transport Fee', value: transTot, color: 'var(--chart-2)' },
        { label: 'Exam Fee', value: examTot, color: 'var(--chart-3)' },
        { label: 'Lab Charges', value: labTot, color: 'var(--chart-4)' }
      ],
      centerLabel: 'Annual Total',
      centerValue: fmtCompactPKR(sm.feeTotal),
      formatVal: fmtPKR
    });

    const filteredFees = ui.parentFeeFilter === 'All' ? student.fees : student.fees.filter(f => f.status === ui.parentFeeFilter);
    const filterBtns = ['All', 'Paid', 'Pending', 'Overdue'].map(f => `
      <button type="button" data-parent-fee-filter="${f}" class="px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${ui.parentFeeFilter === f ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${f}</button>
    `).join('');

    return `
      ${profileBanner}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        ${chartCard('Fee Payment Status', 'Paid vs Pending vs Overdue summary', feeDonutHtml)}
        ${chartCard('Fee Component Breakdown', 'Annual distribution by fee head', feeCompDonut)}
      </div>
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">Monthly Fee Challans</h3>
          <div class="flex items-center gap-1.5 flex-wrap">${filterBtns}</div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">Month</th>
                <th class="px-4 py-2.5 font-medium">Challan No</th>
                <th class="px-4 py-2.5 font-medium">Tuition</th>
                <th class="px-4 py-2.5 font-medium">Extras</th>
                <th class="px-4 py-2.5 font-medium">Total</th>
                <th class="px-4 py-2.5 font-medium">Status</th>
                <th class="px-4 py-2.5 font-medium text-right">Receipt</th>
              </tr>
            </thead>
            <tbody>
              ${filteredFees.map(f => `
                <tr class="border-b border-[var(--border)] last:border-b-0">
                  <td class="px-4 py-2.5 font-medium">${esc(f.month)} ${ACADEMIC_YEAR}</td>
                  <td class="px-4 py-2.5 font-mono text-xs text-[var(--muted-foreground)]">${esc(f.challanNo)}</td>
                  <td class="px-4 py-2.5 tabular-nums">${fmtPKR(f.tuition)}</td>
                  <td class="px-4 py-2.5 tabular-nums">${fmtPKR(f.lab + f.exam + f.transport)}</td>
                  <td class="px-4 py-2.5 tabular-nums font-semibold">${fmtPKR(f.total)}</td>
                  <td class="px-4 py-2.5">${statusBadge(f.status)}</td>
                  <td class="px-4 py-2.5 text-right">
                    <button type="button" data-view-challan="${esc(student.id)}|${esc(f.month)}" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">View</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  const gradeBuckets = { 'A+': 0, A: 0, B: 0, 'C/D': 0 };
  student.results.forEach(r => {
    const score = ui.parentResultTerm === 'Mid-Term' ? r.midTerm : r.finalTerm;
    const g = calcGrade(score);
    if (g === 'A+') gradeBuckets['A+']++;
    else if (g === 'A') gradeBuckets.A++;
    else if (g === 'B') gradeBuckets.B++;
    else gradeBuckets['C/D']++;
  });

  const gradeDonut = buildDonutChartHtml({
    items: [
      { label: 'A+ (90%+)', value: gradeBuckets['A+'], color: 'var(--success)' },
      { label: 'A (80–89%)', value: gradeBuckets.A, color: 'var(--chart-1)' },
      { label: 'B (70–79%)', value: gradeBuckets.B, color: 'var(--warning)' },
      { label: 'C/D (<70%)', value: gradeBuckets['C/D'], color: 'var(--error)' }
    ],
    centerLabel: 'Avg Score',
    centerValue: fmtPct(ui.parentResultTerm === 'Mid-Term' ? sm.avgMid : sm.avgFinal, 1),
    formatVal: (v) => `${v} subj`
  });

  const termBtns = ['All', 'Mid-Term', 'Final Term'].map(t => `
    <button type="button" data-parent-term="${t}" class="px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${ui.parentResultTerm === t ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'}">${t}</button>
  `).join('');

  return `
    ${profileBanner}
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
      <div class="xl:col-span-2">${chartCard('Mid-Term vs Final Term Performance', 'Marks obtained per subject out of 100', resultBarHtml)}</div>
      <div>${chartCard('Grade Distribution', `${ui.parentResultTerm === 'All' ? 'Final Term' : ui.parentResultTerm} breakdown`, gradeDonut)}</div>
    </div>
    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
      <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold">Student Report Card</h3>
        <div class="flex items-center gap-1.5">${termBtns}</div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
            <tr>
              <th class="px-4 py-2.5 font-medium">Subject</th>
              <th class="px-4 py-2.5 font-medium">Max Marks</th>
              ${ui.parentResultTerm !== 'Final Term' ? '<th class="px-4 py-2.5 font-medium">Mid-Term</th>' : ''}
              ${ui.parentResultTerm !== 'Mid-Term' ? '<th class="px-4 py-2.5 font-medium">Final Term</th>' : ''}
              <th class="px-4 py-2.5 font-medium">Grade</th>
              <th class="px-4 py-2.5 font-medium">Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${student.results.map(r => {
              const score = ui.parentResultTerm === 'Mid-Term' ? r.midTerm : r.finalTerm;
              return `
                <tr class="border-b border-[var(--border)] last:border-b-0">
                  <td class="px-4 py-2.5 font-medium">${esc(r.subject)}</td>
                  <td class="px-4 py-2.5 tabular-nums">${r.totalMarks}</td>
                  ${ui.parentResultTerm !== 'Final Term' ? `<td class="px-4 py-2.5 tabular-nums">${r.midTerm}</td>` : ''}
                  ${ui.parentResultTerm !== 'Mid-Term' ? `<td class="px-4 py-2.5 tabular-nums font-semibold">${r.finalTerm}</td>` : ''}
                  <td class="px-4 py-2.5">${statusBadge(calcGrade(score))}</td>
                  <td class="px-4 py-2.5 text-xs text-[var(--muted-foreground)]">${esc(r.remarks)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function wireParentEvents(render) {
  document.querySelectorAll('[data-parent-fee-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.ui.parentFeeFilter = btn.getAttribute('data-parent-fee-filter');
      render();
    });
  });

  document.querySelectorAll('[data-parent-term]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.ui.parentResultTerm = btn.getAttribute('data-parent-term');
      render();
    });
  });

  document.querySelectorAll('[data-view-challan]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [sid, month] = btn.getAttribute('data-view-challan').split('|');
      const st = store.state.students.find(s => s.id === sid);
      const f = st && st.fees.find(x => x.month === month);
      if (!f) return;
      openModal(`Fee Challan — ${f.month} ${ACADEMIC_YEAR}`, `
        <div class="space-y-4">
          <div class="flex justify-between items-start border-b border-[var(--border)] pb-3">
            <div>
              <div class="font-semibold text-sm">${SCHOOL_NAME}</div>
              <div class="text-xs text-[var(--muted-foreground)]">Challan No: <span class="font-mono">${esc(f.challanNo)}</span></div>
            </div>
            ${statusBadge(f.status)}
          </div>
          <div class="grid grid-cols-2 gap-2 text-xs">
            <div><span class="text-[var(--muted-foreground)]">Student:</span> <strong>${esc(st.name)}</strong></div>
            <div><span class="text-[var(--muted-foreground)]">Class:</span> <strong>${esc(st.grade)}-${esc(st.section)}</strong></div>
            <div><span class="text-[var(--muted-foreground)]">Due Date:</span> ${esc(f.dueDate)}</div>
            <div><span class="text-[var(--muted-foreground)]">Paid Date:</span> ${esc(f.paidDate || 'Unpaid')}</div>
          </div>
          <div class="border border-[var(--border)] rounded-xl divide-y divide-[var(--border)] text-sm">
            <div class="flex justify-between px-3.5 py-2"><span>Monthly Tuition Fee</span><span class="tabular-nums">${fmtPKR(f.tuition)}</span></div>
            <div class="flex justify-between px-3.5 py-2"><span>Lab Charges</span><span class="tabular-nums">${fmtPKR(f.lab)}</span></div>
            <div class="flex justify-between px-3.5 py-2"><span>Examination Fee</span><span class="tabular-nums">${fmtPKR(f.exam)}</span></div>
            <div class="flex justify-between px-3.5 py-2"><span>Transport Fee</span><span class="tabular-nums">${fmtPKR(f.transport)}</span></div>
            <div class="flex justify-between px-3.5 py-2.5 font-semibold bg-[var(--content)]"><span>Total Amount</span><span class="tabular-nums">${fmtPKR(f.total)}</span></div>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="window.print()" class="px-3.5 py-2 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">${ICONS.printer}<span>Print Challan</span></button>
          </div>
        </div>
      `, 'max-w-md');
    });
  });
}
