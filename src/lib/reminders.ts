// Recordatorios sin servidor: un evento diario con aviso para el calendario del móvil o del ordenador.
import type { Reminder } from './store.ts';

const REMINDER_ICS: Record<Reminder['id'], { title: (n: string) => string; note: string; path: string }> = {
  morning: { title: (n) => `Buenos días${n ? ` ${n}` : ''}: tu oración de la mañana`, note: 'Empieza el día rezando con Zarzu.', path: '/oracion' },
  gospel: { title: () => 'Evangelio del día', note: 'Lee el evangelio de hoy en Zarzu.', path: '/liturgia' },
  evening: { title: (n) => `Buenas noches${n ? ` ${n}` : ''}: oración de la noche`, note: 'Termina el día con una oración antes de descansar.', path: '/oracion' },
};
/** Archivo .ics con un aviso diario por recordatorio, a la hora elegida (hora local del dispositivo). */
export function remindersIcs(reminders: Reminder[], name: string, origin = location.origin): string {
  const esc = (x: string) => x.replace(/([,;\\])/g, '\\$1');
  const now = new Date(), p2 = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}`;
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const events = reminders.filter((r) => r.enabled && /^\d{2}:\d{2}$/.test(r.time)).map((r) => {
    const m = REMINDER_ICS[r.id], url = origin + m.path, title = esc(m.title(name.trim()));
    return ['BEGIN:VEVENT', `UID:zarzu-${r.id}@zarzu.app`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${r.time.replace(':', '')}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY',
      `SUMMARY:${title}`, `DESCRIPTION:${esc(`${m.note} ${url}`)}`, `URL:${url}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zarzu//Recordatorios//ES\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:Zarzu\r\n${events.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
}

/** Novena de Navidad: un evento con aviso cada día del 16 al 24 de diciembre, a la hora elegida. */
export function novenaIcs(year: number, time = '21:00', origin = location.origin): string {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), hm = /^\d{2}:\d{2}$/.test(time) ? time.replace(':', '') : '2100';
  const events = Array.from({ length: 9 }, (_, i) => {
    const n = i + 1, url = `${origin}/adviento/novena/${n}`, title = `Novena de Navidad: día ${n} de 9`;
    return ['BEGIN:VEVENT', `UID:zarzu-novena-${year}-${n}@zarzu.app`, `DTSTAMP:${stamp}`, `DTSTART:${year}12${16 + i}T${hm}00`, 'DURATION:PT15M',
      `SUMMARY:${title}`, `DESCRIPTION:Reza el día ${n} de la novena en Zarzu. ${url}`, `URL:${url}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zarzu//Novena//ES\r\nCALSCALE:GREGORIAN\r\nX-WR-CALNAME:Novena de Navidad\r\n${events.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
}
