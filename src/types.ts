export interface Mudanza {
  id: number;
  nombre: string;
  tel: string;
  dir: string;
  fecha: string; // YYYY-MM-DD
  hora: string;  // HH:MM
  tipo: string;  // Casa completa, Departamento, Oficina, etc.
  items: number;
  servicio: 'solo' | 'ayuda';
  dist: number;
  duracion: number;
  precio: number;
  pago: string;
  estado: 'pendiente' | 'confirmado' | 'cancelado';
}

export type TabId = 'nueva' | 'agenda' | 'timeline' | 'config';
export type FilterType = 'todas' | 'hoy' | 'semana';
