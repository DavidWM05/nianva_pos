import { DOCUMENT } from '@angular/common';
import { inject, signal } from '@angular/core';
import { PaletaSelectorComponent } from '@nianva/ui-forms';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { breakpoints, PALETAS_UI } from '@nianva/ui-tokens';

@Component({
  selector: 'cat-tokens-page',
  standalone: true,
  imports: [PageHeaderComponent, SectionComponent, PaletaSelectorComponent],
  template: `
    <ui-page-header clave="catalogo-tokens" subtitulo="Colores, tipografía, espaciado y breakpoints" />

    <ui-section titulo="Paletas">
      <ui-paleta-selector [opciones]="opcionesPaleta" [seleccion]="paleta()" (seleccionada)="elegir($event)" />
    </ui-section>

    <ui-section titulo="Breakpoints">
      <ul>
        <li>sm: {{ breakpoints.sm }} px</li>
        <li>md: {{ breakpoints.md }} px</li>
        <li>lg: {{ breakpoints.lg }} px</li>
        <li>xl: {{ breakpoints.xl }} px</li>
      </ul>
    </ui-section>

    <ui-section titulo="Colores semánticos">
      <ul>
        <li>--nv-primario (primario de la paleta)</li>
        <li>--nv-acento (acento de la paleta)</li>
        <li>--nv-texto</li>
        <li>--nv-texto-suave</li>
        <li>--nv-peligro</li>
        <li>--nv-exito</li>
        <li>--nv-advertencia (ámbar, no naranja)</li>
        <li>--nv-info</li>
      </ul>
    </ui-section>

    <ui-section titulo="Superficie de navegacion (UI-21)">
      <ul>
        <li>--nv-superficie-navegacion-fondo y -texto</li>
        <li>--nv-superficie-navegacion-texto-suave y -borde</li>
        <li>--nv-superficie-navegacion-hover-fondo</li>
        <li>--nv-superficie-navegacion-activo-fondo (primario de la paleta) y -activo-texto</li>
        <li>--nv-superficie-navegacion-foco</li>
      </ul>
    </ui-section>

    <ui-section titulo="Tipografía y radios">
      <p>Fuente: Inter, system-ui, Segoe UI, sans-serif.</p>
      <p>Escala: xs 0.75rem, sm 0.8125rem, base 0.875rem, md 1rem, lg 1.125rem, xl 1.25rem, 2xl 1.5rem.</p>
      <p>Radios: sm 0.25rem, md 0.375rem, lg 0.5rem, xl 0.75rem, full 9999px.</p>
    </ui-section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TokensPage {
  private readonly html = inject(DOCUMENT).documentElement;
  protected readonly opcionesPaleta = PALETAS_UI;
  protected readonly paleta = signal<(typeof PALETAS_UI)[number]['clave']>(
    PALETAS_UI.find((opcion) => opcion.clave === this.html.dataset['nvPaleta'])?.clave ?? 'nianva',
  );

  protected elegir(clave: (typeof PALETAS_UI)[number]['clave']): void {
    this.paleta.set(clave);
    if (clave === 'nianva') this.html.removeAttribute('data-nv-paleta');
    else this.html.setAttribute('data-nv-paleta', clave);
  }

  protected readonly breakpoints = breakpoints;
}
