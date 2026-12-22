// La misa elegida en «Voy a esta misa». Las horas son las de la iglesia (misas.org), leídas como hora del dispositivo.
import type { PlannedMass } from './store.ts';

export function massAt(p: Pick<PlannedMass, 'at'>): Date { const [y, mo, d, h, mi] = p.at.split(/[-T:]/).map(Number); return new Date(y, mo - 1, d, h, mi); }
/** Se guarda en Hoy hasta que acaba el día de la misa (o dos horas después, si es de noche). */
export function massOver(p: Pick<PlannedMass, 'at'>, now = new Date()): boolean {
  const at = massAt(p), end = new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1).getTime();
  return now.getTime() >= Math.max(end, at.getTime() + 2 * 3600_000);
}
