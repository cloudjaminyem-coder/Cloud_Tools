import { plusJours } from './dates';

export interface Evenement { id: string; titre: string; date: string; note?: string }

const echapper = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');

/** Une ligne d'agenda fait 75 octets au plus : la suite est repliée, sans couper un caractère. */
function plier(ligne: string): string {
  const enc = new TextEncoder();
  let r = '', taille = 0;
  for (const c of ligne) {
    const n = enc.encode(c).length;
    if (taille + n > 74) { r += '\r\n '; taille = 1; }
    r += c; taille += n;
  }
  return r;
}

/** Fichier d'agenda : journée entière, avec un rappel la veille à 9 h. */
export function ecrireIcs(evenements: Evenement[], maintenant: Date): string {
  const compact = (j: string) => j.replaceAll('-', '');
  const horodatage = maintenant.toISOString().replace(/[-:]|\.\d{3}/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Plan Azure revendeurs//FR', 'CALSCALE:GREGORIAN', ...evenements.flatMap((e) => [
    'BEGIN:VEVENT', `UID:${echapper(e.id)}@plan-azure-revendeurs`, `DTSTAMP:${horodatage}`,
    `DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(plusJours(e.date, 1))}`,
    `SUMMARY:${echapper(e.titre)}`, ...(e.note ? [`DESCRIPTION:${echapper(e.note)}`] : []), 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${echapper(e.titre)}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT',
  ]), 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
}
