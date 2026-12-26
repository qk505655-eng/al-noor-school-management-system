import { ACADEMIC_YEAR, ICONS, MONTHS } from '../data/constants.js';
import { downloadCSV, esc, fmtPKR, slugUsername, todayISO, uid } from '../data/helpers.js';
import { makeMonthlyPayroll, makeMonthlyStudentAttendance, makeMonthlyTeacherAttendance, makeResults, makeStudentFees } from '../data/seed.js';
import { addAudit, nextStudentId, nextTeacherId, resetState, saveState, store } from '../data/state.js';
import { closeModal, inputField, kpiCard, openModal, showToast } from '../components/ui.js';

export function renderKpoDashboard() {
  const { state, ui } = store;

  const kpis = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      ${kpiCard('Registered Students', String(state.students.length), 'Synced to Parent & Mgmt portals', ICONS.users, 'Live', 'soft-badge-primary')}
      ${kpiCard('Registered Teachers', String(state.teachers.length), 'Synced to Teacher & Mgmt portals', ICONS.briefcase, 'Live', 'soft-badge-success')}
      ${kpiCard('Active Credentials', String(state.users.filter(u => u.active).length), 'Separate usernames & passwords', ICONS.key, `${state.users.filter(u => u.role === 'parent').length} Parents`, 'soft-badge-muted')}
      ${kpiCard('Pending / Overdue Fees', String(state.students.flatMap(s => s.fees).filter(f => f.status !== 'Paid').length), 'Open challans across all grades', ICONS.wallet, 'Actionable', 'soft-badge-warning')}
    </div>
  `;

  const credBanner = ui.kpoLastCreatedCred ? `
    <div class="bg-[var(--card)] border border-[var(--success)]/50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 fade-in">
      <div>
        <div class="text-sm font-semibold text-[var(--success)]">Registration Saved & Login Account Created</div>
        <div class="text-xs text-[var(--foreground)] mt-1">
          ${esc(ui.kpoLastCreatedCred.roleLabel)} Portal &mdash;
          Name: <strong>${esc(ui.kpoLastCreatedCred.name)}</strong> &middot;
          Username: <code class="font-mono px-1.5 py-0.5 rounded bg-[var(--content)]">${esc(ui.kpoLastCreatedCred.username)}</code> &middot;
          Password: <code class="font-mono px-1.5 py-0.5 rounded bg-[var(--content)]">${esc(ui.kpoLastCreatedCred.password)}</code>
        </div>
      </div>
      <button type="button" id="dismiss-cred-banner" class="p-1.5 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--content)] cursor-pointer">${ICONS.close}</button>
    </div>
  ` : '';

  if (ui.activeTab === 'student_reg') {
    const editing = ui.kpoEditingStudentId ? state.students.find(s => s.id === ui.kpoEditingStudentId) : null;
    const linkedUser = editing ? state.users.find(u => u.linkedId === editing.id && u.role === 'parent') : null;
    const suggestedId = editing ? editing.id : nextStudentId();
    const sq = ui.kpoStudentSearch.trim().toLowerCase();
    const list = state.students.filter(s => !sq || s.name.toLowerCase().includes(sq) || s.id.toLowerCase().includes(sq) || s.grade.toLowerCase().includes(sq) || s.fatherName.toLowerCase().includes(sq));

    return `
      ${kpis}
      ${credBanner}
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--border)]">
          <div>
            <h2 class="text-base font-semibold">${editing ? `Edit Student: ${esc(editing.name)}` : 'Student Registration Feeding Window'}</h2>
            <p class="text-xs text-[var(--muted-foreground)] mt-0.5">Register a new student and automatically provision their Parent username & password.</p>
          </div>
          ${editing ? `<button type="button" id="cancel-edit-student" class="px-3 py-1.5 rounded-lg bg-[var(--content)] text-xs font-medium text-[var(--foreground)] cursor-pointer">Cancel Edit</button>` : `<span class="text-xs font-mono px-2.5 py-1 rounded bg-[var(--content)] text-[var(--muted-foreground)]">Next ID: ${esc(suggestedId)}</span>`}
        </div>

        <form id="kpo-student-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${inputField('stu-name', 'Student Full Name *', editing ? editing.name : '', 'text', 'e.g. Zain Ali Khan', true)}
          ${inputField('stu-father', 'Father / Guardian Name *', editing ? editing.fatherName : '', 'text', 'e.g. Muhammad Ali Khan', true)}
          ${inputField('stu-bform', 'B-Form / CNIC', editing ? editing.bForm : '', 'text', '35202-0000000-1', false)}
          ${inputField('stu-dob', 'Date of Birth', editing ? editing.dob : '2014-05-10', 'date', '', false)}
          <div>
            <label for="stu-gender" class="block text-xs font-medium text-[var(--foreground)] mb-1">Gender</label>
            <select id="stu-gender" name="gender" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)]">
              ${['Male', 'Female'].map(g => `<option value="${g}" ${(editing && editing.gender === g) ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label for="stu-grade" class="block text-xs font-medium text-[var(--foreground)] mb-1">Grade *</label>
              <select id="stu-grade" name="grade" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)]">
                ${['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'].map(g => `<option value="${g}" ${(editing ? editing.grade : 'Grade 8') === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="stu-section" class="block text-xs font-medium text-[var(--foreground)] mb-1">Section</label>
              <select id="stu-section" name="section" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)]">
                ${['A', 'B', 'C'].map(sec => `<option value="${sec}" ${(editing ? editing.section : 'A') === sec ? 'selected' : ''}>${sec}</option>`).join('')}
              </select>
            </div>
          </div>
          ${inputField('stu-tuition', 'Monthly Tuition Fee (PKR) *', editing ? editing.tuition : 12000, 'number', '12000', true)}
          ${inputField('stu-phone', 'Guardian Phone *', editing ? editing.phone : '', 'text', '0300-1234567', true)}
          ${inputField('stu-address', 'Home Address', editing ? editing.address : '', 'text', 'Model Town, Lahore', false)}

          <div class="sm:col-span-2 lg:col-span-3 pt-2 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            ${inputField('stu-username', 'Parent Login Username *', linkedUser ? linkedUser.username : '', 'text', 'e.g. parent.zain', true)}
            ${inputField('stu-password', 'Parent Login Password *', linkedUser ? linkedUser.password : 'Parent@123', 'text', 'Parent@123', true)}
            <div>
              <button type="submit" class="w-full py-2.5 px-4 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-95 transition cursor-pointer">
                ${editing ? 'Update Student Record' : 'Register Student'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">Registered Students (${list.length})</h3>
          <div class="relative w-full sm:w-64">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]">${ICONS.search}</span>
            <input id="kpo-stu-search" type="text" value="${esc(ui.kpoStudentSearch)}" placeholder="Search student, ID, grade..." class="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">ID / Roll</th>
                <th class="px-4 py-2.5 font-medium">Student & Guardian</th>
                <th class="px-4 py-2.5 font-medium">Class</th>
                <th class="px-4 py-2.5 font-medium">Tuition</th>
                <th class="px-4 py-2.5 font-medium">Parent Login</th>
                <th class="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(s => {
                const pu = state.users.find(u => u.linkedId === s.id && u.role === 'parent');
                return `
                  <tr class="border-b border-[var(--border)] last:border-b-0">
                    <td class="px-4 py-2.5 font-mono text-xs">${esc(s.id)}<br/><span class="text-[var(--muted-foreground)]">${esc(s.rollNo)}</span></td>
                    <td class="px-4 py-2.5"><div class="font-medium">${esc(s.name)}</div><div class="text-xs text-[var(--muted-foreground)]">${esc(s.fatherName)} &middot; ${esc(s.phone)}</div></td>
                    <td class="px-4 py-2.5">${esc(s.grade)}-${esc(s.section)}</td>
                    <td class="px-4 py-2.5 tabular-nums">${fmtPKR(s.tuition)}</td>
                    <td class="px-4 py-2.5 font-mono text-xs text-[var(--muted-foreground)]">${pu ? `${esc(pu.username)} / ${esc(pu.password)}` : '—'}</td>
                    <td class="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                      <button type="button" data-edit-student="${esc(s.id)}" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">Edit</button>
                      <button type="button" data-del-student="${esc(s.id)}" class="text-xs font-medium text-[var(--error)] hover:underline cursor-pointer">Delete</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (ui.activeTab === 'teacher_reg') {
    const editing = ui.kpoEditingTeacherId ? state.teachers.find(t => t.id === ui.kpoEditingTeacherId) : null;
    const linkedUser = editing ? state.users.find(u => u.linkedId === editing.id && u.role === 'teacher') : null;
    const suggestedId = editing ? editing.id : nextTeacherId();
    const tq = ui.kpoTeacherSearch.trim().toLowerCase();
    const list = state.teachers.filter(t => !tq || t.name.toLowerCase().includes(tq) || t.id.toLowerCase().includes(tq) || t.department.toLowerCase().includes(tq));

    return `
      ${kpis}
      ${credBanner}
      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--border)]">
          <div>
            <h2 class="text-base font-semibold">${editing ? `Edit Teacher: ${esc(editing.name)}` : 'Teacher Registration Feeding Window'}</h2>
            <p class="text-xs text-[var(--muted-foreground)] mt-0.5">Enroll faculty members with salary structure, overtime rate, and Teacher portal credentials.</p>
          </div>
          ${editing ? `<button type="button" id="cancel-edit-teacher" class="px-3 py-1.5 rounded-lg bg-[var(--content)] text-xs font-medium text-[var(--foreground)] cursor-pointer">Cancel Edit</button>` : `<span class="text-xs font-mono px-2.5 py-1 rounded bg-[var(--content)] text-[var(--muted-foreground)]">Next ID: ${esc(suggestedId)}</span>`}
        </div>

        <form id="kpo-teacher-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${inputField('tch-name', 'Teacher Full Name *', editing ? editing.name : '', 'text', 'e.g. Kamran Qadri', true)}
          ${inputField('tch-cnic', 'CNIC Number', editing ? editing.cnic : '', 'text', '35202-0000000-1', false)}
          <div>
            <label for="tch-dept" class="block text-xs font-medium text-[var(--foreground)] mb-1">Department *</label>
            <select id="tch-dept" name="department" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)]">
              ${['Mathematics', 'Sciences', 'Languages', 'Computer Science', 'Urdu & Islamiyat', 'Social Studies'].map(d => `<option value="${d}" ${(editing ? editing.department : 'Mathematics') === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          ${inputField('tch-desig', 'Designation *', editing ? editing.designation : 'Teacher', 'text', 'Senior Teacher', true)}
          ${inputField('tch-qual', 'Qualification', editing ? editing.qualification : '', 'text', 'M.Sc / M.Phil', false)}
          ${inputField('tch-subjects', 'Subjects Taught *', editing ? editing.subjects : '', 'text', 'Physics, Mathematics', true)}
          ${inputField('tch-base', 'Base Monthly Salary (PKR) *', editing ? editing.baseSalary : 65000, 'number', '65000', true)}
          ${inputField('tch-allow', 'Allowances (PKR)', editing ? editing.allowance : 12000, 'number', '12000', false)}
          ${inputField('tch-otrate', 'Overtime Rate / Hr (PKR) *', editing ? editing.otRate : 900, 'number', '900', true)}
          ${inputField('tch-phone', 'Phone Number *', editing ? editing.phone : '', 'text', '0300-1234567', true)}
          ${inputField('tch-email', 'Email Address', editing ? editing.email : '', 'email', 'teacher@alnoor.edu.pk', false)}
          ${inputField('tch-join', 'Joining Date', editing ? editing.joiningDate : todayISO(), 'date', '', false)}

          <div class="sm:col-span-2 lg:col-span-3 pt-2 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            ${inputField('tch-username', 'Teacher Login Username *', linkedUser ? linkedUser.username : '', 'text', 'e.g. teacher.kamran', true)}
            ${inputField('tch-password', 'Teacher Login Password *', linkedUser ? linkedUser.password : 'Teach@123', 'text', 'Teach@123', true)}
            <div>
              <button type="submit" class="w-full py-2.5 px-4 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium hover:opacity-95 transition cursor-pointer">
                ${editing ? 'Update Teacher Record' : 'Register Teacher'}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div class="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-semibold">Registered Teachers (${list.length})</h3>
          <div class="relative w-full sm:w-64">
            <span class="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]">${ICONS.search}</span>
            <input id="kpo-tch-search" type="text" value="${esc(ui.kpoTeacherSearch)}" placeholder="Search teacher, ID, dept..." class="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-xs text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
              <tr>
                <th class="px-4 py-2.5 font-medium">ID</th>
                <th class="px-4 py-2.5 font-medium">Name & Dept</th>
                <th class="px-4 py-2.5 font-medium">Base + Allow.</th>
                <th class="px-4 py-2.5 font-medium">OT Rate</th>
                <th class="px-4 py-2.5 font-medium">Teacher Login</th>
                <th class="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(t => {
                const tu = state.users.find(u => u.linkedId === t.id && u.role === 'teacher');
                return `
                  <tr class="border-b border-[var(--border)] last:border-b-0">
                    <td class="px-4 py-2.5 font-mono text-xs">${esc(t.id)}</td>
                    <td class="px-4 py-2.5"><div class="font-medium">${esc(t.name)}</div><div class="text-xs text-[var(--muted-foreground)]">${esc(t.designation)} &middot; ${esc(t.department)}</div></td>
                    <td class="px-4 py-2.5 tabular-nums">${fmtPKR(t.baseSalary + t.allowance)}</td>
                    <td class="px-4 py-2.5 tabular-nums">${fmtPKR(t.otRate)}/hr</td>
                    <td class="px-4 py-2.5 font-mono text-xs text-[var(--muted-foreground)]">${tu ? `${esc(tu.username)} / ${esc(tu.password)}` : '—'}</td>
                    <td class="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                      <button type="button" data-edit-teacher="${esc(t.id)}" class="text-xs font-medium text-[var(--link)] hover:underline cursor-pointer">Edit</button>
                      <button type="button" data-del-teacher="${esc(t.id)}" class="text-xs font-medium text-[var(--error)] hover:underline cursor-pointer">Delete</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  if (ui.activeTab === 'quick_feed') {
    const stuId = ui.kpoFeedStudentId || (state.students[0] && state.students[0].id) || '';
    const tchId = ui.kpoFeedTeacherId || (state.teachers[0] && state.teachers[0].id) || '';
    const stu = state.students.find(s => s.id === stuId);
    const tch = state.teachers.find(t => t.id === tchId);
    const mi = ui.kpoFeedMonthIdx;

    return `
      <div class="flex items-center gap-2 flex-wrap">
        <button type="button" data-kpo-feed-type="student" class="px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${ui.kpoFeedType === 'student' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">Feed Student Attendance / Fees / Marks</button>
        <button type="button" data-kpo-feed-type="teacher" class="px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${ui.kpoFeedType === 'teacher' ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)]'}">Feed Teacher Attendance / Overtime / Salary Adj.</button>
      </div>

      ${ui.kpoFeedType === 'student' && stu ? `
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-[var(--border)]">
            <div>
              <label class="block text-xs font-medium mb-1">Select Student</label>
              <select id="feed-student-sel" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
                ${state.students.map(s => `<option value="${esc(s.id)}" ${s.id === stu.id ? 'selected' : ''}>${esc(s.name)} (${esc(s.grade)}-${esc(s.section)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">Month</label>
              <select id="feed-month-sel" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
                ${MONTHS.map((m, i) => `<option value="${i}" ${i === mi ? 'selected' : ''}>${m} ${ACADEMIC_YEAR}</option>`).join('')}
              </select>
            </div>
          </div>

          <form id="feed-student-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${inputField('fs-present', `Present Days (of ${stu.attendance[mi].working})`, stu.attendance[mi].present, 'number', '', true)}
            ${inputField('fs-leave', 'Leave Days', stu.attendance[mi].leave, 'number', '', true)}
            ${inputField('fs-late', 'Late Arrivals', stu.attendance[mi].late, 'number', '', true)}
            <div>
              <label for="fs-feestatus" class="block text-xs font-medium mb-1">Fee Status (${stu.fees[mi].month})</label>
              <select id="fs-feestatus" name="feeStatus" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
                ${['Paid', 'Pending', 'Overdue'].map(st => `<option value="${st}" ${stu.fees[mi].status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>

            <div class="sm:col-span-2 lg:col-span-4 pt-2 border-t border-[var(--border)]">
              <div class="text-xs font-semibold text-[var(--muted-foreground)] mb-3">Update Final Term Subject Marks (out of 100)</div>
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                ${stu.results.map((r, ri) => `
                  <div>
                    <label class="block text-xs text-[var(--muted-foreground)] mb-1 truncate">${esc(r.subject)}</label>
                    <input type="number" min="0" max="100" name="res_${ri}" value="${r.finalTerm}" class="w-full px-2.5 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm tabular-nums" />
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium cursor-pointer">Save Updates to Student Dashboard</button>
            </div>
          </form>
        </div>
      ` : ''}

      ${ui.kpoFeedType === 'teacher' && tch ? `
        <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-3 border-b border-[var(--border)]">
            <div>
              <label class="block text-xs font-medium mb-1">Select Teacher</label>
              <select id="feed-teacher-sel" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
                ${state.teachers.map(t => `<option value="${esc(t.id)}" ${t.id === tch.id ? 'selected' : ''}>${esc(t.name)} (${esc(t.department)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium mb-1">Month</label>
              <select id="feed-month-sel" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
                ${MONTHS.map((m, i) => `<option value="${i}" ${i === mi ? 'selected' : ''}>${m} ${ACADEMIC_YEAR}</option>`).join('')}
              </select>
            </div>
          </div>

          <form id="feed-teacher-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            ${inputField('ft-present', `Present Days (of ${tch.attendance[mi].working})`, tch.attendance[mi].present, 'number', '', true)}
            ${inputField('ft-leave', 'Leave Days', tch.attendance[mi].leave, 'number', '', true)}
            ${inputField('ft-ot', `Overtime Hours (@ ${fmtPKR(tch.otRate)}/hr)`, tch.payroll[mi].otHours, 'number', '', true)}
            ${inputField('ft-bonus', 'Performance Bonus (PKR)', tch.payroll[mi].perfBonus, 'number', '', false)}
            ${inputField('ft-examduty', 'Exam Duty Allowance (PKR)', tch.payroll[mi].examDuty, 'number', '', false)}
            ${inputField('ft-extraclass', 'Extra Class Incentive (PKR)', tch.payroll[mi].extraClass, 'number', '', false)}
            ${inputField('ft-lateded', 'Late Deduction (PKR)', tch.payroll[mi].lateDed, 'number', '', false)}
            ${inputField('ft-unpaidded', 'Unpaid Leave Deduction (PKR)', tch.payroll[mi].unpaidDed, 'number', '', false)}
            <div>
              <label for="ft-status" class="block text-xs font-medium mb-1">Payroll Status</label>
              <select id="ft-status" name="status" class="w-full px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] text-sm">
                ${['Disbursed', 'Scheduled'].map(st => `<option value="${st}" ${tch.payroll[mi].status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div class="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button type="submit" class="px-5 py-2.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-sm font-medium cursor-pointer">Save Updates to Teacher Dashboard</button>
            </div>
          </form>
        </div>
      ` : ''}
    `;
  }

  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <button type="button" id="export-students-csv" class="bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] rounded-xl p-4 text-left flex items-center gap-3 transition cursor-pointer">
        <span class="w-9 h-9 rounded-lg soft-badge-primary flex items-center justify-center shrink-0">${ICONS.download}</span>
        <div><div class="text-sm font-semibold">Export Students CSV</div><div class="text-xs text-[var(--muted-foreground)]">${state.students.length} records</div></div>
      </button>
      <button type="button" id="export-teachers-csv" class="bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] rounded-xl p-4 text-left flex items-center gap-3 transition cursor-pointer">
        <span class="w-9 h-9 rounded-lg soft-badge-success flex items-center justify-center shrink-0">${ICONS.download}</span>
        <div><div class="text-sm font-semibold">Export Teachers CSV</div><div class="text-xs text-[var(--muted-foreground)]">${state.teachers.length} records</div></div>
      </button>
      <button type="button" id="export-creds-csv" class="bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] rounded-xl p-4 text-left flex items-center gap-3 transition cursor-pointer">
        <span class="w-9 h-9 rounded-lg soft-badge-warning flex items-center justify-center shrink-0">${ICONS.key}</span>
        <div><div class="text-sm font-semibold">Export Credentials CSV</div><div class="text-xs text-[var(--muted-foreground)]">${state.users.length} accounts</div></div>
      </button>
      <button type="button" id="reset-demo-data-btn" class="bg-[var(--card)] border border-[var(--border)] hover:border-[var(--error)] rounded-xl p-4 text-left flex items-center gap-3 transition cursor-pointer">
        <span class="w-9 h-9 rounded-lg soft-badge-error flex items-center justify-center shrink-0">${ICONS.refresh}</span>
        <div><div class="text-sm font-semibold">Reset Demo Data</div><div class="text-xs text-[var(--muted-foreground)]">Restore defaults</div></div>
      </button>
    </div>

    <div class="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
      <div class="px-4 py-3 border-b border-[var(--border)]"><h3 class="text-sm font-semibold">Recent Data Entry Audit Log</h3></div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-[var(--content)] text-xs text-[var(--muted-foreground)]">
            <tr>
              <th class="px-4 py-2.5 font-medium">Timestamp</th>
              <th class="px-4 py-2.5 font-medium">Operator</th>
              <th class="px-4 py-2.5 font-medium">Action</th>
              <th class="px-4 py-2.5 font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            ${state.auditLog.map(log => `
              <tr class="border-b border-[var(--border)] last:border-b-0">
                <td class="px-4 py-2.5 font-mono text-xs text-[var(--muted-foreground)] whitespace-nowrap">${esc(log.timestamp)}</td>
                <td class="px-4 py-2.5 font-mono text-xs">${esc(log.actor)}</td>
                <td class="px-4 py-2.5 font-medium whitespace-nowrap">${esc(log.action)}</td>
                <td class="px-4 py-2.5 text-xs text-[var(--muted-foreground)]">${esc(log.detail)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function wireKpoEvents(render) {
  const { state, ui } = store;

  const dismissCred = document.getElementById('dismiss-cred-banner');
  if (dismissCred) dismissCred.addEventListener('click', () => { ui.kpoLastCreatedCred = null; render(); });

  const stuNameIn = document.getElementById('stu-name');
  const stuUserIn = document.getElementById('stu-username');
  if (stuNameIn && stuUserIn && !ui.kpoEditingStudentId) {
    stuNameIn.addEventListener('input', () => {
      if (!stuUserIn.dataset.touched) stuUserIn.value = slugUsername(stuNameIn.value, 'parent');
    });
    stuUserIn.addEventListener('input', () => { stuUserIn.dataset.touched = '1'; });
  }

  const tchNameIn = document.getElementById('tch-name');
  const tchUserIn = document.getElementById('tch-username');
  if (tchNameIn && tchUserIn && !ui.kpoEditingTeacherId) {
    tchNameIn.addEventListener('input', () => {
      if (!tchUserIn.dataset.touched) tchUserIn.value = slugUsername(tchNameIn.value, 'teacher');
    });
    tchUserIn.addEventListener('input', () => { tchUserIn.dataset.touched = '1'; });
  }

  const stuForm = document.getElementById('kpo-student-form');
  if (stuForm) {
    stuForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('stu-name').value.trim();
      const fatherName = document.getElementById('stu-father').value.trim();
      const bForm = document.getElementById('stu-bform').value.trim();
      const dob = document.getElementById('stu-dob').value;
      const gender = document.getElementById('stu-gender').value;
      const grade = document.getElementById('stu-grade').value;
      const section = document.getElementById('stu-section').value;
      const tuition = Number(document.getElementById('stu-tuition').value) || 0;
      const phone = document.getElementById('stu-phone').value.trim();
      const address = document.getElementById('stu-address').value.trim();
      const username = document.getElementById('stu-username').value.trim().toLowerCase();
      const password = document.getElementById('stu-password').value;

      if (tuition <= 0) return showToast('Tuition fee must be greater than 0', 'error');
      if (password.length < 6) return showToast('Password must be at least 6 characters', 'error');

      if (ui.kpoEditingStudentId) {
        const st = state.students.find(s => s.id === ui.kpoEditingStudentId);
        const linked = state.users.find(u => u.linkedId === st.id && u.role === 'parent');
        if (state.users.some(u => u.username.toLowerCase() === username && (!linked || u.id !== linked.id))) {
          return showToast('Username is already taken by another account', 'error');
        }
        Object.assign(st, { name, fatherName, bForm, dob, gender, grade, section, tuition, phone, address });
        if (linked) Object.assign(linked, { username, password, displayName: fatherName });
        else state.users.push({ id: uid('USR'), username, password, role: 'parent', displayName: fatherName, linkedId: st.id, active: true, createdAt: todayISO() });
        addAudit('Student Updated', `Updated ${st.name} (${st.id}) and parent login ${username}`);
        ui.kpoEditingStudentId = null;
        ui.kpoLastCreatedCred = { roleLabel: 'Parent', name, username, password };
        saveState();
        showToast(`Updated ${name}`);
      } else {
        if (state.users.some(u => u.username.toLowerCase() === username)) {
          return showToast(`Username "${username}" already exists. Please choose another.`, 'error');
        }
        const id = nextStudentId();
        const gNum = grade.replace(/\D/g, '') || '8';
        const rollNo = `${gNum}${section}-${String(state.students.length + 1).padStart(2, '0')}`;
        const defaultTeacher = (state.teachers[state.students.length % Math.max(1, state.teachers.length)] || { name: 'Sana Malik' }).name;
        state.students.unshift({
          id, rollNo, name, fatherName, bForm, dob, gender, grade, section, phone, address, tuition,
          admissionDate: todayISO(), classTeacher: defaultTeacher,
          attendance: makeMonthlyStudentAttendance(93),
          fees: makeStudentFees(tuition, state.students.length + 1),
          results: makeResults(80)
        });
        state.users.push({ id: uid('USR'), username, password, role: 'parent', displayName: fatherName, linkedId: id, active: true, createdAt: todayISO() });
        addAudit('Student Registered', `Registered ${name} (${id}) in ${grade}-${section} with login ${username}`);
        ui.kpoLastCreatedCred = { roleLabel: 'Parent', name, username, password };
        saveState();
        showToast(`Registered ${name} — Parent login ready!`);
      }
      render();
    });
  }

  const tchForm = document.getElementById('kpo-teacher-form');
  if (tchForm) {
    tchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('tch-name').value.trim();
      const cnic = document.getElementById('tch-cnic').value.trim();
      const department = document.getElementById('tch-dept').value;
      const designation = document.getElementById('tch-desig').value.trim();
      const qualification = document.getElementById('tch-qual').value.trim();
      const subjects = document.getElementById('tch-subjects').value.trim();
      const baseSalary = Number(document.getElementById('tch-base').value) || 0;
      const allowance = Number(document.getElementById('tch-allow').value) || 0;
      const otRate = Number(document.getElementById('tch-otrate').value) || 0;
      const phone = document.getElementById('tch-phone').value.trim();
      const email = document.getElementById('tch-email').value.trim();
      const joiningDate = document.getElementById('tch-join').value || todayISO();
      const username = document.getElementById('tch-username').value.trim().toLowerCase();
      const password = document.getElementById('tch-password').value;

      if (baseSalary <= 0) return showToast('Base salary must be greater than 0', 'error');
      if (password.length < 6) return showToast('Password must be at least 6 characters', 'error');

      if (ui.kpoEditingTeacherId) {
        const t = state.teachers.find(x => x.id === ui.kpoEditingTeacherId);
        const linked = state.users.find(u => u.linkedId === t.id && u.role === 'teacher');
        if (state.users.some(u => u.username.toLowerCase() === username && (!linked || u.id !== linked.id))) {
          return showToast('Username is already taken by another account', 'error');
        }
        Object.assign(t, { name, cnic, department, designation, qualification, subjects, baseSalary, allowance, otRate, phone, email, joiningDate });
        if (linked) Object.assign(linked, { username, password, displayName: name });
        else state.users.push({ id: uid('USR'), username, password, role: 'teacher', displayName: name, linkedId: t.id, active: true, createdAt: todayISO() });
        addAudit('Teacher Updated', `Updated ${t.name} (${t.id}) and login ${username}`);
        ui.kpoEditingTeacherId = null;
        ui.kpoLastCreatedCred = { roleLabel: 'Teacher', name, username, password };
        saveState();
        showToast(`Updated ${name}`);
      } else {
        if (state.users.some(u => u.username.toLowerCase() === username)) {
          return showToast(`Username "${username}" already exists. Please choose another.`, 'error');
        }
        const id = nextTeacherId();
        state.teachers.unshift({
          id, name, cnic, gender: 'Not Specified', department, designation, qualification, subjects,
          phone, email, joiningDate, baseSalary, allowance, otRate,
          attendance: makeMonthlyTeacherAttendance(94),
          payroll: makeMonthlyPayroll(baseSalary, allowance, otRate, state.teachers.length + 1)
        });
        state.users.push({ id: uid('USR'), username, password, role: 'teacher', displayName: name, linkedId: id, active: true, createdAt: todayISO() });
        addAudit('Teacher Registered', `Registered ${name} (${id}) in ${department} with login ${username}`);
        ui.kpoLastCreatedCred = { roleLabel: 'Teacher', name, username, password };
        saveState();
        showToast(`Registered ${name} — Teacher login ready!`);
      }
      render();
    });
  }

  const cancelEditStu = document.getElementById('cancel-edit-student');
  if (cancelEditStu) cancelEditStu.addEventListener('click', () => { ui.kpoEditingStudentId = null; render(); });
  const cancelEditTch = document.getElementById('cancel-edit-teacher');
  if (cancelEditTch) cancelEditTch.addEventListener('click', () => { ui.kpoEditingTeacherId = null; render(); });

  document.querySelectorAll('[data-edit-student]').forEach(btn => {
    btn.addEventListener('click', () => { ui.kpoEditingStudentId = btn.getAttribute('data-edit-student'); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });
  document.querySelectorAll('[data-del-student]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sid = btn.getAttribute('data-del-student');
      const st = state.students.find(s => s.id === sid);
      if (!st) return;
      state.students = state.students.filter(s => s.id !== sid);
      state.users = state.users.filter(u => !(u.linkedId === sid && u.role === 'parent'));
      addAudit('Student Removed', `Deleted student ${st.name} (${sid})`);
      saveState();
      showToast(`Deleted ${st.name}`);
      render();
    });
  });

  document.querySelectorAll('[data-edit-teacher]').forEach(btn => {
    btn.addEventListener('click', () => { ui.kpoEditingTeacherId = btn.getAttribute('data-edit-teacher'); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });
  document.querySelectorAll('[data-del-teacher]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tid = btn.getAttribute('data-del-teacher');
      const t = state.teachers.find(x => x.id === tid);
      if (!t) return;
      state.teachers = state.teachers.filter(x => x.id !== tid);
      state.users = state.users.filter(u => !(u.linkedId === tid && u.role === 'teacher'));
      addAudit('Teacher Removed', `Deleted teacher ${t.name} (${tid})`);
      saveState();
      showToast(`Deleted ${t.name}`);
      render();
    });
  });

  const stuSearch = document.getElementById('kpo-stu-search');
  if (stuSearch) {
    stuSearch.addEventListener('input', () => {
      ui.kpoStudentSearch = stuSearch.value;
      const pos = stuSearch.selectionStart;
      render();
      const el = document.getElementById('kpo-stu-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }
  const tchSearch = document.getElementById('kpo-tch-search');
  if (tchSearch) {
    tchSearch.addEventListener('input', () => {
      ui.kpoTeacherSearch = tchSearch.value;
      const pos = tchSearch.selectionStart;
      render();
      const el = document.getElementById('kpo-tch-search');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }

  document.querySelectorAll('[data-kpo-feed-type]').forEach(btn => {
    btn.addEventListener('click', () => { ui.kpoFeedType = btn.getAttribute('data-kpo-feed-type'); render(); });
  });
  const feedStuSel = document.getElementById('feed-student-sel');
  if (feedStuSel) feedStuSel.addEventListener('change', () => { ui.kpoFeedStudentId = feedStuSel.value; render(); });
  const feedTchSel = document.getElementById('feed-teacher-sel');
  if (feedTchSel) feedTchSel.addEventListener('change', () => { ui.kpoFeedTeacherId = feedTchSel.value; render(); });
  const feedMonthSel = document.getElementById('feed-month-sel');
  if (feedMonthSel) feedMonthSel.addEventListener('change', () => { ui.kpoFeedMonthIdx = Number(feedMonthSel.value); render(); });

  const feedStuForm = document.getElementById('feed-student-form');
  if (feedStuForm) {
    feedStuForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const sid = ui.kpoFeedStudentId || state.students[0].id;
      const st = state.students.find(s => s.id === sid);
      const mi = ui.kpoFeedMonthIdx;
      const att = st.attendance[mi];
      const present = Math.min(att.working, Math.max(0, Number(document.getElementById('fs-present').value) || 0));
      const leave = Math.min(att.working - present, Math.max(0, Number(document.getElementById('fs-leave').value) || 0));
      att.present = present;
      att.leave = leave;
      att.absent = Math.max(0, att.working - present - leave);
      att.late = Math.max(0, Number(document.getElementById('fs-late').value) || 0);

      const feeStatus = document.getElementById('fs-feestatus').value;
      st.fees[mi].status = feeStatus;
      st.fees[mi].paidDate = feeStatus === 'Paid' ? todayISO() : '';

      st.results.forEach((r, ri) => {
        const val = Math.min(100, Math.max(0, Number(feedStuForm[`res_${ri}`].value) || 0));
        r.finalTerm = val;
        r.remarks = val >= 85 ? 'Excellent' : val >= 75 ? 'Very Good' : val >= 65 ? 'Satisfactory' : 'Needs Focus';
      });
      addAudit('Student Feed Saved', `Updated ${st.name} (${MONTHS[mi]} attendance, fee=${feeStatus}, final marks).`);
      saveState();
      showToast(`Saved live updates for ${st.name}`);
      render();
    });
  }

  const feedTchForm = document.getElementById('feed-teacher-form');
  if (feedTchForm) {
    feedTchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const tid = ui.kpoFeedTeacherId || state.teachers[0].id;
      const t = state.teachers.find(x => x.id === tid);
      const mi = ui.kpoFeedMonthIdx;
      const att = t.attendance[mi];
      const present = Math.min(att.working, Math.max(0, Number(document.getElementById('ft-present').value) || 0));
      const leave = Math.min(att.working - present, Math.max(0, Number(document.getElementById('ft-leave').value) || 0));
      att.present = present;
      att.leave = leave;
      att.absent = Math.max(0, att.working - present - leave);

      const p = t.payroll[mi];
      p.otHours = Math.max(0, Number(document.getElementById('ft-ot').value) || 0);
      p.overtimePay = p.otHours * p.otRate;
      p.perfBonus = Math.max(0, Number(document.getElementById('ft-bonus').value) || 0);
      p.examDuty = Math.max(0, Number(document.getElementById('ft-examduty').value) || 0);
      p.extraClass = Math.max(0, Number(document.getElementById('ft-extraclass').value) || 0);
      p.incentive = p.perfBonus + p.examDuty + p.extraClass;
      p.lateDed = Math.max(0, Number(document.getElementById('ft-lateded').value) || 0);
      p.unpaidDed = Math.max(0, Number(document.getElementById('ft-unpaidded').value) || 0);
      p.deduction = p.tax + p.eobi + p.lateDed + p.unpaidDed;
      p.gross = p.baseSalary + p.allowance + p.overtimePay + p.incentive;
      p.net = p.gross - p.deduction;
      p.status = document.getElementById('ft-status').value;

      addAudit('Payroll Feed Saved', `Updated ${t.name} (${MONTHS[mi]} OT=${p.otHours}h, Net=${fmtPKR(p.net)}).`);
      saveState();
      showToast(`Saved live payroll updates for ${t.name}`);
      render();
    });
  }

  const expStu = document.getElementById('export-students-csv');
  if (expStu) {
    expStu.addEventListener('click', () => {
      downloadCSV('students_register.csv',
        ['ID', 'RollNo', 'Name', 'FatherName', 'BForm', 'Grade', 'Section', 'TuitionPKR', 'Phone', 'ParentUsername'],
        state.students.map(s => {
          const u = state.users.find(x => x.linkedId === s.id && x.role === 'parent');
          return [s.id, s.rollNo, s.name, s.fatherName, s.bForm, s.grade, s.section, s.tuition, s.phone, u ? u.username : ''];
        }),
        showToast
      );
    });
  }
  const expTch = document.getElementById('export-teachers-csv');
  if (expTch) {
    expTch.addEventListener('click', () => {
      downloadCSV('teachers_register.csv',
        ['ID', 'Name', 'Department', 'Designation', 'BaseSalary', 'Allowance', 'OvertimeRate', 'Phone', 'TeacherUsername'],
        state.teachers.map(t => {
          const u = state.users.find(x => x.linkedId === t.id && x.role === 'teacher');
          return [t.id, t.name, t.department, t.designation, t.baseSalary, t.allowance, t.otRate, t.phone, u ? u.username : ''];
        }),
        showToast
      );
    });
  }
  const expCred = document.getElementById('export-creds-csv');
  if (expCred) {
    expCred.addEventListener('click', () => {
      downloadCSV('sms_credentials.csv',
        ['Role', 'DisplayName', 'Username', 'Password', 'Status', 'LinkedID'],
        state.users.map(u => [u.role, u.displayName, u.username, u.password, u.active ? 'Active' : 'Disabled', u.linkedId || '']),
        showToast
      );
    });
  }

  const resetBtn = document.getElementById('reset-demo-data-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      openModal('Reset All Demo Data?', `
        <p class="text-sm text-[var(--muted-foreground)] mb-4">This will restore the default seeded students, teachers, payroll, attendance, and login accounts. Any custom entries you added will be replaced.</p>
        <div class="flex justify-end gap-2">
          <button type="button" id="rst-cancel" class="px-3.5 py-2 rounded-lg bg-[var(--content)] text-xs font-medium cursor-pointer">Cancel</button>
          <button type="button" id="rst-confirm" class="px-4 py-2 rounded-lg soft-badge-error border border-[var(--error)]/40 text-xs font-semibold hover:opacity-90 cursor-pointer">Reset Everything</button>
        </div>
      `, 'max-w-sm');
      document.getElementById('rst-cancel').addEventListener('click', closeModal);
      document.getElementById('rst-confirm').addEventListener('click', () => {
        resetState();
        ui.kpoEditingStudentId = null;
        ui.kpoEditingTeacherId = null;
        ui.kpoLastCreatedCred = null;
        closeModal();
        showToast('Demo data restored to defaults');
        render();
      });
    });
  }
}
