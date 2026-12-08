import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import type { ImportacionCatalogoResource } from '@nianva/api-contrato';
import { FormatoCatalogo, ImportacionCatalogoService, ModoImportacionCatalogo } from '@nianva/domain-inventario';
import { SesionActualService } from '@nianva/domain-sesion';
import { ColumnaListado, MetaListado, TablaComponent } from '@nianva/ui-data';
import { AlertComponent } from '@nianva/ui-feedback';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { DatosComponent, PageComponent, SectionComponent } from '@nianva/ui-layout';
import { mensajeError, ToastService } from '@nianva/ui-shared';
import { finalize } from 'rxjs';
import { IntentoOperacion } from '../../../core/operaciones/intento-operacion';
import { DescargarCatalogoService } from './descargar-catalogo.service';

type Incidencia = ImportacionCatalogoResource['errores'][number];

@Component({
  selector: 'nucleo-importacion-catalogo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, MatButton, AlertComponent, BtnEnviarComponent, DatosComponent, PageComponent, SectionComponent, TablaComponent],
  templateUrl: './importacion-catalogo.component.html',
})
export class ImportacionCatalogoComponent {
  private readonly api = inject(ImportacionCatalogoService);
  private readonly descargas = inject(DescargarCatalogoService);
  private readonly sesion = inject(SesionActualService);
  private readonly toast = inject(ToastService);
  private readonly destruir = inject(DestroyRef);
  private readonly intento = new IntentoOperacion();

  protected readonly formato = signal<FormatoCatalogo>('csv');
  protected readonly modo = signal<ModoImportacionCatalogo>('crear');
  protected readonly archivo = signal<File | null>(null);
  protected readonly vista = signal<ImportacionCatalogoResource | null>(null);
  protected readonly descargando = signal(false);
  protected readonly validando = signal(false);
  protected readonly aplicando = signal(false);
  protected readonly ocupado = computed(() => this.validando() || this.aplicando());
  protected readonly aplicada = computed(() => this.vista()?.estado === 'aplicada');
  protected readonly puedeActualizar = computed(() => this.sesion.visible('inventario.editar', undefined, 'catalogo'));
  protected readonly puedeAplicar = computed(() => this.vista()?.errores.length === 0 && !this.ocupado() && !this.aplicada());
  protected readonly columnas: ColumnaListado<Incidencia>[] = [
    { campo: 'fila', encabezado: 'Fila', tipo: 'texto' },
    { campo: 'columna', encabezado: 'Columna', tipo: 'texto' },
    { campo: 'mensaje', encabezado: 'Mensaje', tipo: 'principal' },
  ];

  protected meta(total: number): MetaListado {
    return { total, page: 1, rows: total, filtros_aplicados: {}, permisos: {} };
  }

  protected descargar(): void {
    if (this.descargando()) return;
    this.descargando.set(true);
    this.descargas.ejecutar('plantilla', this.formato(), this.destruir, () => this.descargando.set(false));
  }

  protected elegirArchivo(evento: Event): void {
    this.archivo.set((evento.target as HTMLInputElement).files?.item(0) ?? null);
    this.vista.set(null);
  }

  protected cambiarModo(modo: ModoImportacionCatalogo): void {
    this.modo.set(modo);
    this.vista.set(null);
  }

  protected validar(): void {
    const archivo = this.archivo();
    if (!archivo || this.ocupado()) return;
    this.vista.set(null);
    this.validando.set(true);
    this.api.previsualizar(archivo, this.puedeActualizar() ? this.modo() : 'crear').pipe(
      takeUntilDestroyed(this.destruir),
      finalize(() => this.validando.set(false)),
    ).subscribe({
      next: (vista) => this.vista.set(vista),
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo validar el archivo.')),
    });
  }

  protected aplicar(): void {
    const vista = this.vista();
    if (!vista || !this.puedeAplicar()) return;
    this.aplicando.set(true);
    this.intento.ejecutar(vista.id, (llave) => this.api.aplicar(vista.id, llave)).pipe(
      takeUntilDestroyed(this.destruir),
      finalize(() => this.aplicando.set(false)),
    ).subscribe({
      next: (aplicada) => this.vista.set(aplicada),
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo aplicar la importación.')),
    });
  }
}
