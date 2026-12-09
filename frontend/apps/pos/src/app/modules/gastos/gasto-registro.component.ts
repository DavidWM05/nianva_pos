import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { SesionActualService } from '@nianva/domain-sesion';
import { CajaService, GastoService, type GastoDetalle } from '@nianva/domain-tpv';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { DineroPipe, FechaHoraPipe } from '@nianva/ui-format';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { AuditLogViewerComponent, RecordTabsComponent, mensajeError, type RecordTabConfig } from '@nianva/ui-shared';
import { finalize } from 'rxjs';
import { IntentoOperacion } from '../../core/operaciones/intento-operacion';

import { RegistroComponent } from '@nianva/ui-registro';
import { GastoCategoriaCampoComponent, type SeleccionGastoCategoria } from './gasto-categoria-campo.component';

@Component({
  selector: 'nucleo-gasto-registro',
  imports: [FormsModule, MatButton, RouterLink, DineroPipe, FechaHoraPipe, DatosComponent, SectionComponent, RegistroCabeceraComponent,
    RegistroComponent, RecordTabsComponent, AuditLogViewerComponent, ModalComponent, CampoComponent, BtnEnviarComponent, GastoCategoriaCampoComponent, SkeletonComponent],
  templateUrl: './gasto-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GastoRegistroComponent {
  private readonly router = inject(Router);
  private readonly caja = inject(CajaService);
  protected readonly cajaAbierta = signal<boolean | null>(null);
  protected readonly errorAlta = signal('');
  protected readonly descripcion = signal('');
  protected readonly monto = signal<number | null>(null);
  protected readonly categoria = signal<SeleccionGastoCategoria>('otros');
  protected readonly limitesAlta = limitesDe('/gastos', 'post');
  protected readonly altaValida = computed(() =>
    this.cajaAbierta() && this.categoria() !== null && !!this.descripcion().trim() && (this.monto() ?? 0) > 0);
  protected readonly gasto = signal<GastoDetalle | null>(null);
  protected readonly estado = signal<'cargando' | 'error' | 'listo'>('cargando');
  protected readonly mostrarAnulacion = signal(false);
  protected readonly motivo = signal('');
  protected readonly error = signal('');
  protected readonly enviando = signal(false);
  protected readonly tabs: RecordTabConfig[] = [{ label: 'Auditoría', icon: 'pi pi-history' }];
  protected readonly limites = limitesDe('/gastos/{gasto}/anular', 'post');
  private readonly sesion = inject(SesionActualService);
  protected readonly puedeAnular = computed(() =>
    this.gasto()?.estado === 'activo' && !!this.sesion.sesion()?.permisos.includes('gastos.anular'));
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  protected readonly nuevo = this.id === '';
  private readonly servicio = inject(GastoService);
  private readonly destroy = inject(DestroyRef);
  private readonly intento = new IntentoOperacion();

  constructor() {
    this.reintentar();
  }

  protected reintentar(): void {
    if (!this.nuevo) {
      this.cargar();
      return;
    }
    this.estado.set('cargando');
    this.caja.actual().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: ({ sesion, permisos }) => {
        this.cajaAbierta.set(!!sesion && permisos.gastos_crear);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.servicio.obtener(this.id).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: (gasto) => {
        this.gasto.set(gasto);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected anular(): void {
    const motivo = this.motivo().trim();
    if (!this.puedeAnular() || !motivo || this.enviando()) return;
    this.enviando.set(true);
    this.error.set('');
    this.intento.ejecutar({ id: this.id, motivo }, (llave) => this.servicio.anular(this.id, motivo, llave)).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: (gasto) => {
        this.gasto.set(gasto);
        this.mostrarAnulacion.set(false);
      },
      error: (error: unknown) => this.error.set(mensajeError(error, 'No se pudo anular el gasto.')),
    });
  }

  protected volverCaja(): void {
    void this.router.navigate(['/tpv/caja']);
  }

  protected guardar(): void {
    const descripcion = this.descripcion().trim();
    const monto = this.monto();
    const categoria = this.categoria();
    if (!this.altaValida() || this.enviando() || monto === null) return;
    const categoriaId = typeof categoria === 'number' ? categoria : undefined;
    this.enviando.set(true);
    this.errorAlta.set('');
    this.intento.ejecutar({ descripcion, monto, categoria_id: categoriaId },
      (llave) => this.servicio.registrar(descripcion, monto, llave, categoriaId)).pipe(
        takeUntilDestroyed(this.destroy), finalize(() => this.enviando.set(false)),
      ).subscribe({
        next: () => void this.router.navigate(['/tpv/caja']),
        error: (error: unknown) => this.errorAlta.set(mensajeError(error, 'No se pudo registrar el gasto.')),
      });
  }
}
