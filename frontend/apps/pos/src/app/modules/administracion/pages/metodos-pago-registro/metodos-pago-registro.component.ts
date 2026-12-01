import { etiquetaMetodoPago } from '../../etiqueta-metodo-pago';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MetodoPagoAdmin, MetodoPagoAdminService, MetodoPagoFormPayload } from '@nianva/domain-administracion';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, RecordTabsComponent, ToastService } from '@nianva/ui-shared';
import { finalize } from 'rxjs';

import { MetodoPagoFormComponent } from '../../metodo-pago-form/metodo-pago-form.component';

/**
 * Vista dedicada, no modal (ver el reporte de Fase B/C): metodo de pago
 * es una entidad raiz. Siempre se crea con el tenant_id del usuario
 * actual (ver MetodoPagoController::store()), nunca como fila global.
 */
/**
 * Vista de registro de Metodo de pago -- General (formulario, `readonly`
 * si falta el permiso de editar O si la fila es del catalogo global,
 * ver el reporte de Fase C) + Auditoria (@defer on viewport).
 */
// UI19-H7c: los datos generales viven en el cuerpo y Auditoría inicia colapsada.
@Component({
  selector: 'nucleo-metodos-pago-registro',
  standalone: true,
  imports: [
    AlertComponent, AuditLogViewerComponent, DatosComponent, MetodoPagoFormComponent, RecordTabsComponent,
    RegistroCabeceraComponent, RegistroComponent, SectionComponent, SkeletonComponent,
  ],
  templateUrl: './metodos-pago-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetodosPagoRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(MetodoPagoAdminService);
  private readonly toast = inject(ToastService);

  @ViewChild(MetodoPagoFormComponent) private formulario?: MetodoPagoFormComponent;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly registro = signal<MetodoPagoAdmin | null>(null);
  protected readonly tipoTexto = computed(() => etiquetaMetodoPago(this.registro()?.tipo ?? ''));
  protected readonly titulo = computed(() => this.registro()?.nombre ?? 'Nuevo método de pago');
  private readonly permisoEditar = signal(false);
  protected readonly puedeEditar = computed(() => this.permisoEditar() && this.registro()?.es_global === false);
  protected readonly guardando = signal(false);
  protected readonly tabs = [{ label: 'Auditoría', icon: 'pi pi-history' }];

  ngOnInit(): void {
    if (!this.nuevo) this.reintentar();
  }

  reintentar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.servicio.obtener(Number(this.id)).subscribe({
      next: ({ metodoPago, permisos }) => {
        this.registro.set(metodoPago);
        this.permisoEditar.set(permisos.editar);
        this.estado.set('listo');
        if (this.ruta.snapshot.queryParamMap?.get('editar') === '1') this.editar();
      },
      error: () => this.estado.set('error'),
    });
  }

  protected editar(): void {
    if (this.puedeEditar()) this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.nuevo) void this.router.navigate(['/metodos-pago']);
    else this.modo.set('lectura');
  }

  onGuardar(payload: MetodoPagoFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion' || (!this.nuevo && !this.puedeEditar())) return;
    const peticion = this.nuevo ? this.servicio.crear(payload) : this.servicio.actualizar(Number(this.id), payload);
    this.guardando.set(true);
    peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (guardado) => {
        this.toast.success(this.nuevo ? 'Método de pago creado.' : 'Cambios guardados.');
        if (this.nuevo) void this.router.navigate(['/metodos-pago', guardado.id]);
        else {
          this.registro.set(guardado);
          this.modo.set('lectura');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error(this.nuevo ? 'No se pudo crear el método de pago.' : 'No se pudo guardar el método de pago.');
        }
      },
    });
  }
}
