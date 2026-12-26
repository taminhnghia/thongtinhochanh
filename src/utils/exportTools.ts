import { LOCALE_DICTIONARIES } from '../i18n/LanguageContext';
import type { AppLanguage } from '../i18n/types';
import { localizeBusinessStatus } from '../i18n/localizedText';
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
  institutionName: string,
  lang: AppLanguage = 'vi'
): void {
  const r = LOCALE_DICTIONARIES[lang].reports;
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

  const uid = `${course.id}-${dateCompact}@hochanh.asia`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//HocHanhAsia//Course Schedule//${lang.toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${dateCompact}T${startTime}`,
    `DTEND:${dateCompact}T${endTime}`,
    `SUMMARY:${escapeIcsText(`${r.icsOpeningPrefix}: ${course.title}`)}`,
    `LOCATION:${escapeIcsText(`${institutionName} - ${course.address}, ${course.city}`)}`,
    `DESCRIPTION:${escapeIcsText(
      `${r.icsClassCode}: ${course.code}\\n${r.icsSchedule}: ${course.scheduleText} (${course.duration})\\n${r.icsCertificate}: ${course.certificateName}`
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
  a.download = `${r.icsFilenamePrefix}-${course.code.toLowerCase()}.ics`;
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

export function downloadCustomIcs(
  event: CustomIcsEvent,
  lang: AppLanguage = 'vi'
): void {
  const dateCompact = (event.startDate || '2027-01-10').replace(/-/g, '').slice(0, 8);
  const fallbackSlug = lang === 'en' ? 'study-reminder' : 'nhac-lich';
  const safeSlug = (event.filenameSlug || event.title || fallbackSlug)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const uid = `${safeSlug || 'event'}-${dateCompact}@hochanh.asia`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//HocHanhAsia//Study Reminder//${lang.toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTART:${dateCompact}T083000`,
    `DTEND:${dateCompact}T103000`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText([event.institutionName, event.address].filter(Boolean).join(' - ') || (lang === 'en' ? 'Hoc Hanh Asia' : 'Học Hành Asia'))}`,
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
  a.download = `${safeSlug || fallbackSlug}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const s = (value || '').replace(/"/g, '""');
  return `"${s}"`;
}

export function exportRegistrationsCsv(
  registrations: CourseRegistration[],
  lang: AppLanguage = 'vi'
): void {
  const r = LOCALE_DICTIONARIES[lang].reports;
  const headers = [
    r.csvHeaderId,
    r.csvHeaderName,
    r.csvHeaderPhone,
    r.csvHeaderEmail,
    r.csvHeaderCourse,
    r.csvHeaderInstitution,
    r.csvHeaderSlot,
    r.csvHeaderStatus,
    r.csvHeaderLearnerNote,
    r.csvHeaderStaffNote,
    r.csvHeaderCreatedAt,
  ];

  const rows = registrations.map((reg) => [
    reg.id,
    reg.learnerName,
    reg.phone,
    reg.email,
    reg.courseTitle,
    reg.institutionName,
    reg.preferredSlot,
    localizeBusinessStatus(reg.status, lang),
    reg.note,
    reg.staffNote,
    reg.createdAt,
  ]);

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  // UTF-8 BOM for clean Unicode display in Microsoft Excel
  const blob = new Blob(['\uFEFF' + csvBody], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const prefix = lang === 'en' ? 'admissions-registrations' : 'ho-so-tuyen-sinh';
  a.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
