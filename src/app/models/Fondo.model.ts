export interface FondoModel {
  id: string;
  nombre: string;
  montoMinimo: number;
  categoria: 'FPV' | 'FIC';
}
