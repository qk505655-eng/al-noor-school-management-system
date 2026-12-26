import { MONTHS } from './constants.js';

export function makeMonthlyStudentAttendance(basePresent) {
  const workingDays = [22, 20, 21, 21, 22, 16, 12, 21, 22, 22, 21, 20];
  return MONTHS.map((m, i) => {
    const w = workingDays[i];
    const variance = ((i * 7 + basePresent) % 3) - 1;
    const present = Math.min(w, Math.max(Math.round(w * 0.72), Math.round((w * basePresent) / 100) + variance));
    const rem = w - present;
    const late = rem > 0 ? (i % 2 === 0 ? 1 : 0) : 0;
    const leave = rem > late ? Math.min(rem - late, i % 3 === 0 ? 1 : 0) : 0;
    const absent = Math.max(0, w - present - leave);
    return { month: m, working: w, present, absent, leave, late };
  });
}

export function makeStudentFees(tuition, seedOffset) {
  return MONTHS.map((m, i) => {
    const lab = i === 0 || i === 8 ? 2000 : 0;
    const exam = i === 4 || i === 10 ? 2500 : 0;
    const transport = seedOffset % 2 === 0 ? 3500 : 0;
    const total = tuition + lab + exam + transport;
    let status = 'Paid';
    let paidDate = `2026-${String(i + 1).padStart(2, '0')}-${String(5 + ((i + seedOffset) % 8)).padStart(2, '0')}`;
    if (i === 11 && seedOffset % 3 !== 0) {
      status = 'Pending';
      paidDate = '';
    } else if (i === 10 && seedOffset % 4 === 1) {
      status = 'Overdue';
      paidDate = '';
    }
    return {
      month: m,
      challanNo: `CH-${2600 + seedOffset * 100 + i + 1}`,
      tuition,
      lab,
      exam,
      transport,
      total,
      dueDate: `2026-${String(i + 1).padStart(2, '0')}-10`,
      paidDate,
      status
    };
  });
}

export function makeMonthlyTeacherAttendance(basePct) {
  const workingDays = [22, 20, 22, 21, 22, 18, 15, 21, 22, 22, 21, 21];
  return MONTHS.map((m, i) => {
    const w = workingDays[i];
    const present = Math.min(w, Math.max(Math.round(w * 0.78), Math.round((w * basePct) / 100) + ((i + Math.round(basePct)) % 2 === 0 ? 0 : -1)));
    const rem = w - present;
    const leave = rem > 0 ? Math.min(rem, 1) : 0;
    const absent = Math.max(0, rem - leave);
    const late = (i + Math.round(basePct)) % 3 === 0 ? 1 : 0;
    return { month: m, working: w, present, absent, leave, late };
  });
}

export function makeMonthlyPayroll(baseSalary, allowance, otRate, seedIdx) {
  return MONTHS.map((m, i) => {
    const otHours = 4 + ((i * 3 + seedIdx * 2) % 13);
    const overtimePay = otHours * otRate;
    const perfBonus = i === 2 || i === 5 || i === 8 || i === 11 ? 5000 + (seedIdx % 3) * 1500 : 0;
    const examDuty = i === 4 || i === 10 ? 3500 : 0;
    const extraClass = otHours >= 11 ? 2000 : 0;
    const incentive = perfBonus + examDuty + extraClass;
    const tax = Math.round(baseSalary * 0.04);
    const eobi = 1800;
    const lateDed = (i + seedIdx) % 3 === 0 ? 750 : 0;
    const unpaidDed = i === 7 && seedIdx % 2 === 1 ? 2500 : 0;
    const deduction = tax + eobi + lateDed + unpaidDed;
    const gross = baseSalary + allowance + overtimePay + incentive;
    const net = gross - deduction;
    return {
      month: m,
      baseSalary,
      allowance,
      otHours,
      otRate,
      overtimePay,
      perfBonus,
      examDuty,
      extraClass,
      incentive,
      tax,
      eobi,
      lateDed,
      unpaidDed,
      deduction,
      gross,
      net,
      status: i < 11 ? 'Disbursed' : 'Scheduled'
    };
  });
}

export function makeResults(baseScore) {
  const subjects = ['Mathematics', 'Physics / Science', 'English', 'Urdu', 'Computer Science', 'Islamiyat'];
  return subjects.map((subject, idx) => {
    const mid = Math.min(98, Math.max(54, baseScore + ((idx * 5 + baseScore) % 13) - 6));
    const fin = Math.min(99, Math.max(56, mid + (idx % 3 === 0 ? 3 : idx % 2 === 0 ? 1 : -2)));
    return {
      subject,
      totalMarks: 100,
      midTerm: mid,
      finalTerm: fin,
      remarks: fin >= 85 ? 'Excellent' : fin >= 75 ? 'Very Good' : fin >= 65 ? 'Satisfactory' : 'Needs Focus'
    };
  });
}

export function buildSeedData() {
  const students = [
    { id: 'STU-1001', rollNo: '8A-01', name: 'Hamza Tariq', fatherName: 'Tariq Mahmood', bForm: '35202-4418923-1', dob: '2012-03-14', gender: 'Male', grade: 'Grade 8', section: 'A', phone: '0300-4455123', address: 'Model Town, Lahore', tuition: 12500, admissionDate: '2022-04-02', classTeacher: 'Sana Malik', attendance: makeMonthlyStudentAttendance(93), fees: makeStudentFees(12500, 1), results: makeResults(84) },
    { id: 'STU-1002', rollNo: '6B-04', name: 'Ayesha Siddiqui', fatherName: 'Imran Siddiqui', bForm: '35202-7721304-2', dob: '2014-08-22', gender: 'Female', grade: 'Grade 6', section: 'B', phone: '0321-8890142', address: 'Gulberg III, Lahore', tuition: 10500, admissionDate: '2023-04-10', classTeacher: 'Nadia Qureshi', attendance: makeMonthlyStudentAttendance(96), fees: makeStudentFees(10500, 2), results: makeResults(89) },
    { id: 'STU-1003', rollNo: '10A-02', name: 'Saad Raza', fatherName: 'Raza ul Haq', bForm: '35201-5501928-3', dob: '2010-01-19', gender: 'Male', grade: 'Grade 10', section: 'A', phone: '0333-4129876', address: 'DHA Phase 4, Lahore', tuition: 15000, admissionDate: '2020-03-28', classTeacher: 'Usman Farooq', attendance: makeMonthlyStudentAttendance(89), fees: makeStudentFees(15000, 3), results: makeResults(79) },
    { id: 'STU-1004', rollNo: '9A-07', name: 'Zainab Noor', fatherName: 'Faisal Noor', bForm: '35202-6612098-4', dob: '2011-06-11', gender: 'Female', grade: 'Grade 9', section: 'A', phone: '0301-7765401', address: 'Johar Town, Lahore', tuition: 14000, admissionDate: '2021-04-05', classTeacher: 'Usman Farooq', attendance: makeMonthlyStudentAttendance(94), fees: makeStudentFees(14000, 4), results: makeResults(87) },
    { id: 'STU-1005', rollNo: '7B-03', name: 'Ali Hassan', fatherName: 'Kamran Hassan', bForm: '35202-3391827-5', dob: '2013-11-03', gender: 'Male', grade: 'Grade 7', section: 'B', phone: '0345-5501298', address: 'Faisal Town, Lahore', tuition: 11500, admissionDate: '2022-08-18', classTeacher: 'Hira Javed', attendance: makeMonthlyStudentAttendance(84), fees: makeStudentFees(11500, 5), results: makeResults(71) },
    { id: 'STU-1006', rollNo: '5A-09', name: 'Mariam Akhtar', fatherName: 'Akhtar Hussain', bForm: '35202-8812345-6', dob: '2015-05-27', gender: 'Female', grade: 'Grade 5', section: 'A', phone: '0302-9918273', address: 'Bahria Town, Lahore', tuition: 9500, admissionDate: '2023-09-01', classTeacher: 'Nadia Qureshi', attendance: makeMonthlyStudentAttendance(95), fees: makeStudentFees(9500, 6), results: makeResults(86) },
    { id: 'STU-1007', rollNo: '4A-05', name: 'Umer Farooq', fatherName: 'Farooq Ahmed', bForm: '35202-9102837-7', dob: '2016-09-12', gender: 'Male', grade: 'Grade 4', section: 'A', phone: '0312-6678123', address: 'Garden Town, Lahore', tuition: 9000, admissionDate: '2024-04-02', classTeacher: 'Nadia Qureshi', attendance: makeMonthlyStudentAttendance(91), fees: makeStudentFees(9000, 7), results: makeResults(76) },
    { id: 'STU-1008', rollNo: '8A-12', name: 'Hania Iqbal', fatherName: 'Iqbal Bhatti', bForm: '35202-2291045-8', dob: '2012-07-08', gender: 'Female', grade: 'Grade 8', section: 'A', phone: '0306-4432198', address: 'Wapda Town, Lahore', tuition: 12500, admissionDate: '2022-04-02', classTeacher: 'Sana Malik', attendance: makeMonthlyStudentAttendance(97), fees: makeStudentFees(12500, 8), results: makeResults(92) },
    { id: 'STU-1009', rollNo: '10A-08', name: 'Daniyal Aslam', fatherName: 'Aslam Pervaiz', bForm: '35201-7712903-9', dob: '2010-12-21', gender: 'Male', grade: 'Grade 10', section: 'A', phone: '0322-7102938', address: 'Cavalry Ground, Lahore', tuition: 15000, admissionDate: '2020-04-01', classTeacher: 'Salman Riaz', attendance: makeMonthlyStudentAttendance(86), fees: makeStudentFees(15000, 9), results: makeResults(68) },
    { id: 'STU-1010', rollNo: '9B-02', name: 'Eman Fatima', fatherName: 'Waqas Fatima', bForm: '35202-1198273-0', dob: '2011-02-16', gender: 'Female', grade: 'Grade 9', section: 'B', phone: '0304-5123498', address: 'Cantt, Lahore', tuition: 14000, admissionDate: '2021-08-14', classTeacher: 'Farah Naz', attendance: makeMonthlyStudentAttendance(92), fees: makeStudentFees(14000, 10), results: makeResults(82) }
  ];

  const teachers = [
    { id: 'TCH-201', name: 'Sana Malik', cnic: '35202-1234567-2', gender: 'Female', department: 'Mathematics', designation: 'Senior Teacher', qualification: 'M.Sc Mathematics', subjects: 'Mathematics, Add. Math', phone: '0300-1122334', email: 'sana.malik@alnoor.edu.pk', joiningDate: '2019-08-01', baseSalary: 68000, allowance: 14000, otRate: 950, attendance: makeMonthlyTeacherAttendance(95), payroll: makeMonthlyPayroll(68000, 14000, 950, 1) },
    { id: 'TCH-202', name: 'Usman Farooq', cnic: '35201-9876543-1', gender: 'Male', department: 'Sciences', designation: 'Head of Department', qualification: 'M.Phil Physics', subjects: 'Physics, General Science', phone: '0321-2233445', email: 'usman.farooq@alnoor.edu.pk', joiningDate: '2017-03-15', baseSalary: 82000, allowance: 18000, otRate: 1100, attendance: makeMonthlyTeacherAttendance(93), payroll: makeMonthlyPayroll(82000, 18000, 1100, 2) },
    { id: 'TCH-203', name: 'Nadia Qureshi', cnic: '35202-4567890-4', gender: 'Female', department: 'Languages', designation: 'Primary Coordinator', qualification: 'M.A English', subjects: 'English, Literature', phone: '0333-3344556', email: 'nadia.qureshi@alnoor.edu.pk', joiningDate: '2020-04-01', baseSalary: 62000, allowance: 12000, otRate: 850, attendance: makeMonthlyTeacherAttendance(96), payroll: makeMonthlyPayroll(62000, 12000, 850, 3) },
    { id: 'TCH-204', name: 'Salman Riaz', cnic: '35202-7654321-3', gender: 'Male', department: 'Computer Science', designation: 'Senior Teacher', qualification: 'BS Computer Science', subjects: 'Computer Science, IT', phone: '0345-4455667', email: 'salman.riaz@alnoor.edu.pk', joiningDate: '2021-01-10', baseSalary: 72000, allowance: 15000, otRate: 1000, attendance: makeMonthlyTeacherAttendance(91), payroll: makeMonthlyPayroll(72000, 15000, 1000, 4) },
    { id: 'TCH-205', name: 'Hira Javed', cnic: '35202-3456789-6', gender: 'Female', department: 'Urdu & Islamiyat', designation: 'Teacher', qualification: 'M.A Urdu', subjects: 'Urdu, Islamiyat', phone: '0301-5566778', email: 'hira.javed@alnoor.edu.pk', joiningDate: '2022-09-01', baseSalary: 56000, allowance: 10000, otRate: 800, attendance: makeMonthlyTeacherAttendance(94), payroll: makeMonthlyPayroll(56000, 10000, 800, 5) },
    { id: 'TCH-206', name: 'Farah Naz', cnic: '35202-8901234-8', gender: 'Female', department: 'Sciences', designation: 'Chemistry Teacher', qualification: 'M.Sc Chemistry', subjects: 'Chemistry, Biology', phone: '0312-6677889', email: 'farah.naz@alnoor.edu.pk', joiningDate: '2020-08-20', baseSalary: 66000, allowance: 13000, otRate: 900, attendance: makeMonthlyTeacherAttendance(92), payroll: makeMonthlyPayroll(66000, 13000, 900, 6) }
  ];

  const users = [
    { id: 'USR-01', username: 'principal.admin', password: 'Admin@123', role: 'management', displayName: 'Dr. Rashid Minhas (Principal)', linkedId: null, active: true, createdAt: '2025-01-10' },
    { id: 'USR-02', username: 'kpo.bilal', password: 'Kpo@123', role: 'kpo', displayName: 'Bilal Ahmed (Senior KPO)', linkedId: null, active: true, createdAt: '2025-01-12' },
    { id: 'USR-03', username: 'parent.hamza', password: 'Parent@123', role: 'parent', displayName: 'Tariq Mahmood', linkedId: 'STU-1001', active: true, createdAt: '2025-02-01' },
    { id: 'USR-04', username: 'parent.ayesha', password: 'Parent@456', role: 'parent', displayName: 'Imran Siddiqui', linkedId: 'STU-1002', active: true, createdAt: '2025-02-04' },
    { id: 'USR-05', username: 'parent.saad', password: 'Parent@123', role: 'parent', displayName: 'Raza ul Haq', linkedId: 'STU-1003', active: true, createdAt: '2025-02-09' },
    { id: 'USR-06', username: 'parent.zainab', password: 'Parent@123', role: 'parent', displayName: 'Faisal Noor', linkedId: 'STU-1004', active: true, createdAt: '2025-02-12' },
    { id: 'USR-07', username: 'parent.ali', password: 'Parent@123', role: 'parent', displayName: 'Kamran Hassan', linkedId: 'STU-1005', active: true, createdAt: '2025-02-15' },
    { id: 'USR-08', username: 'parent.mariam', password: 'Parent@123', role: 'parent', displayName: 'Akhtar Hussain', linkedId: 'STU-1006', active: true, createdAt: '2025-02-18' },
    { id: 'USR-09', username: 'parent.umer', password: 'Parent@123', role: 'parent', displayName: 'Farooq Ahmed', linkedId: 'STU-1007', active: true, createdAt: '2025-02-20' },
    { id: 'USR-10', username: 'parent.hania', password: 'Parent@123', role: 'parent', displayName: 'Iqbal Bhatti', linkedId: 'STU-1008', active: true, createdAt: '2025-02-21' },
    { id: 'USR-11', username: 'parent.daniyal', password: 'Parent@123', role: 'parent', displayName: 'Aslam Pervaiz', linkedId: 'STU-1009', active: true, createdAt: '2025-02-22' },
    { id: 'USR-12', username: 'parent.eman', password: 'Parent@123', role: 'parent', displayName: 'Waqas Fatima', linkedId: 'STU-1010', active: true, createdAt: '2025-02-25' },
    { id: 'USR-13', username: 'teacher.sana', password: 'Teach@123', role: 'teacher', displayName: 'Sana Malik', linkedId: 'TCH-201', active: true, createdAt: '2025-01-20' },
    { id: 'USR-14', username: 'teacher.usman', password: 'Teach@456', role: 'teacher', displayName: 'Usman Farooq', linkedId: 'TCH-202', active: true, createdAt: '2025-01-21' },
    { id: 'USR-15', username: 'teacher.nadia', password: 'Teach@123', role: 'teacher', displayName: 'Nadia Qureshi', linkedId: 'TCH-203', active: true, createdAt: '2025-01-22' },
    { id: 'USR-16', username: 'teacher.salman', password: 'Teach@123', role: 'teacher', displayName: 'Salman Riaz', linkedId: 'TCH-204', active: true, createdAt: '2025-01-23' },
    { id: 'USR-17', username: 'teacher.hira', password: 'Teach@123', role: 'teacher', displayName: 'Hira Javed', linkedId: 'TCH-205', active: true, createdAt: '2025-01-24' },
    { id: 'USR-18', username: 'teacher.farah', password: 'Teach@123', role: 'teacher', displayName: 'Farah Naz', linkedId: 'TCH-206', active: true, createdAt: '2025-01-25' }
  ];

  const auditLog = [
    { id: 'LOG-1', timestamp: '2026-12-24 09:42', actor: 'kpo.bilal', action: 'Updated Exam Marks', detail: 'Final Term results finalized for Grade 8-A.' },
    { id: 'LOG-2', timestamp: '2026-12-23 14:15', actor: 'kpo.bilal', action: 'Fee Payment Posted', detail: 'Verified Dec challan payment for Ayesha Siddiqui (STU-1002).' },
    { id: 'LOG-3', timestamp: '2026-12-22 11:30', actor: 'kpo.bilal', action: 'Payroll Overtime Feed', detail: 'Logged Dec overtime hours for 6 faculty members.' },
    { id: 'LOG-4', timestamp: '2026-12-20 10:05', actor: 'principal.admin', action: 'Bonus Approved', detail: 'Quarter-4 performance incentives approved for faculty.' }
  ];

  return { students, teachers, users, auditLog };
}
