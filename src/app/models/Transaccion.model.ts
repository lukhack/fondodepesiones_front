export interface TransaccionModel {
  id: string;
  tipo: 'APERTURA' | 'CANCELACION';
  fondoId: string;
  fondoNombre: string;
  monto: number;
  fecha: string; // ISO
}
