import { Routes } from '@angular/router';

export const appRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./paginas/indice.page').then((m) => m.IndicePage),
  },
  {
    path: 'tokens',
    loadComponent: () => import('./paginas/tokens.page').then((m) => m.TokensPage),
  },
  {
    path: 'material',
    loadComponent: () => import('./paginas/material.page').then((m) => m.MaterialPage),
  },
  {
    path: 'format',
    loadComponent: () => import('./paginas/format.page').then((m) => m.FormatPage),
  },
  {
    path: 'feedback',
    loadComponent: () => import('./paginas/feedback.page').then((m) => m.FeedbackPage),
  },
  {
    path: 'actions',
    loadComponent: () => import('./paginas/actions.page').then((m) => m.ActionsPage),
  },
  {
    path: 'layout',
    loadComponent: () => import('./paginas/layout.page').then((m) => m.LayoutPage),
  },
  {
    path: 'data',
    loadComponent: () => import('./paginas/data.page').then((m) => m.DataPage),
  },
  {
    path: 'filtros',
    loadComponent: () => import('./paginas/filtros.page').then((m) => m.FiltrosPage),
  },
  {
    path: 'forms',
    loadComponent: () => import('./paginas/forms.page').then((m) => m.FormsPage),
  },
  {
    path: 'registro',
    loadComponent: () => import('./paginas/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'overlays',
    loadComponent: () => import('./paginas/overlays.page').then((m) => m.OverlaysPage),
  },
  {
    path: 'print',
    loadComponent: () => import('./paginas/print.page').then((m) => m.PrintPage),
  },
  {
    path: 'print/etiquetas',
    loadComponent: () => import('./paginas/etiquetas.page').then((m) => m.EtiquetasPage),
  },
  {
    path: 'print/efectivo',
    loadComponent: () => import('./paginas/efectivo.page').then((m) => m.EfectivoPage),
  },
  {
    path: 'print/remision',
    loadComponent: () => import('./paginas/remision.page').then((m) => m.RemisionPage),
  },
  {
    path: 'report',
    loadComponent: () => import('./paginas/report.page').then((m) => m.ReportPage),
  },
  {
    path: 'report/serie',
    data: { serie: true },
    loadComponent: () => import('./paginas/report.page').then((m) => m.ReportPage),
  },
  {
    path: 'espacio-venta',
    loadComponent: () => import('./paginas/espacio-venta.page').then((m) => m.EspacioVentaPage),
  },
  { path: '**', redirectTo: '' },
];
