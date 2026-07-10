/**
 * Convert time string "HH:MM" to minutes from start of day
 */
export function toMin(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Convert minutes from start of day back to "HH:MM" format
 */
export function fromMin(m: number): string {
  const hours = Math.floor(m / 60) % 24;
  const mins = m % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Format a YYYY-MM-DD date string into long Spanish format (e.g. "miércoles, 1 de julio")
 */
export function fmtFecha(f: string): string {
  if (!f) return '';
  const d = new Date(f + 'T12:00:00'); // set noon to avoid timezone shifts
  return d.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

/**
 * Standard Argentinian Peso Currency Formatter
 */
export function fmtPesos(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Estimate the duration of a freight/mudanza based on items, service type, distance, and manual overwrite
 */
export function estimateDuration(
  items: number,
  servicio: 'solo' | 'ayuda',
  dist: number,
  manualHours: string
): number {
  if (manualHours && parseFloat(manualHours) > 0) {
    return parseFloat(manualHours);
  }
  let baseHours = 1;
  const n = items || 0;
  baseHours += n * 0.1;
  if (servicio === 'ayuda') {
    baseHours += n * 0.05 + 0.5;
  }
  baseHours += (dist || 0) / 40;
  // Round to nearest 15 minutes (0.25 hours)
  return Math.round(baseHours * 4) / 4;
}
