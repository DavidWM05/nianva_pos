import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Categoria, CategoriaService, CategoriaFormPayload } from '@nianva/domain-inventario';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, RecordTabsComponent, ToastService } from '@nianva/ui-shared';
import { finalize } from 'rxjs';

import { CategoriaFormComponent } from '../../categoria-form/categoria-form.component';

/**
 * Vista dedicada, no modal (ver el reporte del punto 1 de Fase B):
 * categoria es una entidad raiz. Mismo patron que ProductoCrearComponent/
 * ClienteCrearComponent.
 */
/**
 * Vista de registro de Categoria -- General (formulario, `readonly` sin
 * permiso de editar) + Auditoria (@defer on viewport). Mismo patron que
 * ReglaPrecioDetalleComponent/CuponDetalleComponent (Fase B).
 */
// UI19-H7c: los datos generales viven en el cuerpo y Auditoría inicia colapsada.
@Component({
  selector: 'nucleo-categorias-registro',
  standalone: true,
  imports: [
    AlertComponent, AuditLogViewerComponent, DatosComponent, CategoriaFormComponent, RecordTabsComponent,
    RegistroCabeceraComponent, RegistroComponent, SectionComponent, SkeletonComponent,
  ],
  templateUrl: './categorias-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriasRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(CategoriaService);
  private readonly toast = inject(ToastService);

  @ViewChild(CategoriaFormComponent) private formulario?: CategoriaFormComponent;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly registro = signal<Categoria | null>(null);
  protected readonly titulo = computed(() => this.registro()?.nombre ?? 'Nueva categoría');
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
      next: ({ categoria, permisos }) => {
        this.registro.set(categoria);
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
    if (this.nuevo) void this.router.navigate(['/inventario/categorias']);
    else this.modo.set('lectura');
  }

  onGuardar(payload: CategoriaFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion' || (!this.nuevo && !this.puedeEditar())) return;
    const peticion = this.nuevo ? this.servicio.crear(payload) : this.servicio.actualizar(Number(this.id), payload);
    this.guardando.set(true);
    peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (guardado) => {
        this.toast.success(this.nuevo ? 'Categoría creada.' : 'Cambios guardados.');
        if (this.nuevo) void this.router.navigate(['/inventario/categorias', guardado.id]);
        else {
          this.registro.set(guardado);
          this.modo.set('lectura');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error(this.nuevo ? 'No se pudo crear la categoría.' : 'No se pudo guardar la categoría.');
        }
      },
    });
  }
}
