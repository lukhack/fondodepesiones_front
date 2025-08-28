import { Routes } from '@angular/router';
import {CuentaComponent} from '@feature/cuenta/cuenta.component';
import {FondoComponent} from '@feature/fondos/fondo.component';
import {TransaccionComponent} from '@feature/transacciones/transaccion.component';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/cuenta/cuenta.component').then(m => m.CuentaComponent) },
  { path: 'fondos', loadComponent: () => import('./features/fondos/fondo.component').then(m => m.FondoComponent) },
  { path: 'transacciones', loadComponent: () => import('./features/transacciones/transaccion.component').then(m => m.TransaccionComponent) },
  { path: '**', redirectTo: '' }
];
