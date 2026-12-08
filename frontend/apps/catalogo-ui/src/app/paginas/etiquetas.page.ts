import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { EtiquetasComponent, prepararEtiquetas } from '@nianva/ui-print';

@Component({
  standalone: true,
  imports: [PageHeaderComponent, SectionComponent, EtiquetasComponent],
  template: `
    <ui-page-header clave="catalogo-etiquetas" />
    <ui-section titulo="Hoja carta">
      <ui-etiquetas [paginas]="carta" formato="carta" />
    </ui-section>
    <ui-section titulo="Etiqueta térmica">
      <ui-etiquetas [paginas]="termica" formato="termica" />
    </ui-section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtiquetasPage {
  protected readonly carta = prepararEtiquetas([
    { nombre: 'Agua mineral · 1 L', codigo: '7501031311309', precio: '12.00', cantidad: 3, mayoreo: { desde: '12', precio: '10.50' } },
    { nombre: 'Jabón para ropa · Paquete', codigo: 'JABON-3', precio: '55.00', cantidad: 3 },
  ]).paginas;
  protected readonly termica = prepararEtiquetas([
    { nombre: 'Agua mineral · 1 L', codigo: '7501031311309', precio: '12.00', cantidad: 1 },
  ]).paginas;
}
