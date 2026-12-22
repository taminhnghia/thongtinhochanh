import { CourseProgram, CourseRegistration } from '../types/education';

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function downloadCourseIcs(
  course: CourseProgram,
  institutionName: string
): void {
  const dateCompact = (course.startDate || '2027-01-10').replace(/-/g, '');
  const startTime =
    course.timeSlot === 'Sáng'
      ? '083000'
      : course.timeSlot === 'Chiều'
      ? '133000'
      : '183000';
  const endTime =
    course.timeSlot === 'Sáng'
      ? '113000'
      : course.timeSlot === 'Chiều'
      ? '163000'
      : '210000';

  const uid = `${course.id}-${dateCompact}@thongtinhochanh.vn`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ThongTinHocHanh//Lich Khai Giang//VI',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${dateCompact}T${startTime}`,
    `DTEND:${dateCompact}T${endTime}`,
    `SUMMARY:${escapeIcsText(`Khai giảng: ${course.title}`)}`,
    `LOCATION:${escapeIcsText(`${institutionName} - ${course.address}, ${course.city}`)}`,
    `DESCRIPTION:${escapeIcsText(
      `Mã lớp: ${course.code}\\nLịch học: ${course.scheduleText} (${course.duration})\\nChứng chỉ: ${course.certificateName}`
    )}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `khai-giang-${course.code.toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface CustomIcsEvent {
  title: string;
  institutionName?: string;
  startDate: string;
  scheduleText?: string;
  address?: string;
  description?: string;
  filenameSlug?: string;
}

export function downloadCustomIcs(event: CustomIcsEvent): void {
  const dateCompact = (event.startDate || '2027-01-10').replace(/-/g, '').slice(0, 8);
  const safeSlug = (event.filenameSlug || event.title || 'nhac-lich')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const uid = `${safeSlug || 'event'}-${dateCompact}@hochanh.asia`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HocHanhAsia//Lich Nhac Hoc Tap//VI',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${dateCompact}T083000`,
    `DTEND:${dateCompact}T103000`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText([event.institutionName, event.address].filter(Boolean).join(' - ') || 'Học Hành Asia')}`,
    `DESCRIPTION:${escapeIcsText([event.scheduleText, event.description].filter(Boolean).join('\\n'))}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug || 'nhac-lich'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const s = (value || '').replace(/"/g, '""');
  return `"${s}"`;
}

export function exportRegistrationsCsv(registrations: CourseRegistration[]): void {
  const headers = [
    'Mã hồ sơ',
    'Họ tên học viên',
    'Số điện thoại',
    'Email',
    'Khóa học',
    'Trường / Trung tâm',
    'Lịch học dự kiến',
    'Trạng thái',
    'Ghi chú học viên',
    'Ghi chú tư vấn viên',
    'Thời gian gửi',
  ];

  const rows = registrations.map((r) => [
    r.id,
    r.learnerName,
    r.phone,
    r.email,
    r.courseTitle,
    r.institutionName,
    r.preferredSlot,
    r.status,
    r.note,
    r.staffNote,
    r.createdAt,
  ]);

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  // UTF-8 BOM for clean Vietnamese display in Microsoft Excel
  const blob = new Blob(['\uFEFF' + csvBody], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ho-so-tuyen-sinh-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
