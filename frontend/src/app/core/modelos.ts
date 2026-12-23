export type EstadoReto = 'PENDIENTE' | 'EN_CURSO' | 'COMPLETADO';

export const ETIQUETA_ESTADO: Record<EstadoReto, string> = {
  PENDIENTE: 'Pendiente',
  EN_CURSO: 'En curso',
  COMPLETADO: 'Completado',
};

export interface Reto {
  id: number;
  titulo: string;
  descripcion: string;
  fecha_inicio: string; // 'AAAA-MM-DD'
  fecha_fin: string | null;
  estado: EstadoReto;
  total_avances: number;
  creado: string;
  actualizado: string;
}

export interface NuevoReto {
  titulo: string;
  descripcion: string;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado: EstadoReto;
}

export interface Avance {
  id: number;
  reto: number;
  fecha: string;
  descripcion: string;
  porcentaje: number;
  creado: string;
}

export type NuevoAvance = Omit<Avance, 'id' | 'creado'>;

export interface TareaSemanal {
  id: number;
  reto: number;
  reto_titulo: string;
  semana: number;
  fecha_inicio: string;
  fecha_fin: string;
  descripcion: string;
  porcentaje: number;
  actualizado: string;
}

/** Respuesta paginada de Django REST Framework. */
export interface Pagina<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type EstadoHistoria = 'POR_HACER' | 'EN_PROGRESO' | 'HECHO';

/** Orden de las columnas del tablero Scrum. */
export const ESTADOS_HISTORIA: EstadoHistoria[] = ['POR_HACER', 'EN_PROGRESO', 'HECHO'];

export const ETIQUETA_HISTORIA: Record<EstadoHistoria, string> = {
  POR_HACER: 'Por hacer',
  EN_PROGRESO: 'En progreso',
  HECHO: 'Hecho',
};

export const ETIQUETA_PRIORIDAD: Record<number, string> = { 1: 'Alta', 2: 'Media', 3: 'Baja' };

/** Serie de Fibonacci para estimar puntos de historia. */
export const PUNTOS_HISTORIA = [1, 2, 3, 5, 8, 13];

export interface HistoriaUsuario {
  id: number;
  reto: number;
  sprint: number | null; // null = Product Backlog
  sprint_semana: number | null;
  titulo: string;
  descripcion: string;
  criterios_aceptacion: string;
  puntos: number;
  prioridad: number;
  estado: EstadoHistoria;
  creado: string;
  actualizado: string;
}

export type NuevaHistoria = Omit<HistoriaUsuario, 'id' | 'sprint_semana' | 'creado' | 'actualizado'>;

