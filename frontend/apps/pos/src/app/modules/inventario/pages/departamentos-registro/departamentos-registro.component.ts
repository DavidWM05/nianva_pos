import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Departamento, DepartamentoService, DepartamentoFormPayload } from '@nianva/domain-inventario';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, RecordTabsComponent, ToastService } from '@nianva/ui-shared';
import { finalize } from 'rxjs';

import { DepartamentoFormComponent } from '../../departamento-form/departamento-form.component';

/**
 * Vista dedicada, no modal (ver el reporte del punto 1 de Fase B):
 * departamento es una entidad raiz. Mismo patron que CategoriaCrearComponent.
 */
/**
 * Vista de registro de Departamento -- General (formulario, `readonly`
 * sin permiso de editar) + Auditoria (@defer on viewport). Mismo patron
 * que CategoriaDetalleComponent.
 */
// UI19-H7c: los datos generales viven en el cuerpo y Auditoría inicia colapsada.
@Component({
  selector: 'nucleo-departamentos-registro',
  standalone: true,
  imports: [
    AlertComponent, AuditLogViewerComponent, DatosComponent, DepartamentoFormComponent, RecordTabsComponent,
    RegistroCabeceraComponent, RegistroComponent, SectionComponent, SkeletonComponent,
  ],
  templateUrl: './departamentos-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartamentosRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(DepartamentoService);
  private readonly toast = inject(ToastService);

  @ViewChild(DepartamentoFormComponent) private formulario?: DepartamentoFormComponent;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly registro = signal<Departamento | null>(null);
  protected readonly titulo = computed(() => this.registro()?.nombre ?? 'Nuevo departamento');
  private readonly permisoEditar = signal(false);
  protected readonly puedeEditar = computed(() => this.permisoEditar());
  protected readonly guardando = signal(false);
  protected readonly tabs = [{ label: 'Auditoría', icon: 'pi pi-history' }];

  ngOnInit(): void {
    if (!this.nuevo) this.reintentar();
  }

  reintentar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.servicio.obtener(Number(this.id)).subscribe({
      next: ({ departamento, permisos }) => {
        this.registro.set(departamento);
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
    if (this.nuevo) void this.router.navigate(['/inventario/departamentos']);
    else this.modo.set('lectura');
  }

  onGuardar(payload: DepartamentoFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion' || (!this.nuevo && !this.puedeEditar())) return;
    const peticion = this.nuevo ? this.servicio.crear(payload) : this.servicio.actualizar(Number(this.id), payload);
    this.guardando.set(true);
    peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (guardado) => {
        this.toast.success(this.nuevo ? 'Departamento creado.' : 'Cambios guardados.');
        if (this.nuevo) void this.router.navigate(['/inventario/departamentos', guardado.id]);
        else {
          this.registro.set(guardado);
          this.modo.set('lectura');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error(this.nuevo ? 'No se pudo crear el departamento.' : 'No se pudo guardar el departamento.');
        }
      },
    });
  }
}
