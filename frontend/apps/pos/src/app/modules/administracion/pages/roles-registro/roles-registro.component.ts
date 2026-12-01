import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CantidadPipe } from '@nianva/ui-format';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, RecordTabConfig, RecordTabsComponent, ToastService } from '@nianva/ui-shared';

import { gruposParaChecklist, RolFormComponent } from '../../rol-form/rol-form.component';
import { GrupoPermisos, PermisoService, Rol, RolFormPayload, RolService } from '@nianva/domain-administracion';

/**
 * Vista dedicada, no modal (ver el reporte de Fase B/C): rol es una
 * entidad raiz. Se crea siempre con es_sistema=false, tenant_id del
 * usuario actual (ver RolController::store()).
 */
// UI19-H7d: alta y detalle comparten este registro.

/**
 * Vista de registro de Rol -- General (formulario, `readonly` si falta
 * el permiso de editar O si es un rol de sistema -- admin/vendedor,
 * ver el reporte) + Auditoria (@defer on viewport). Mismo patron que
 * ClienteDetalleComponent (es_sistema).
 */
// UI19-H7d: Datos generales va en el cuerpo, con Auditoría como única pestaña.
@Component({
  selector: 'nucleo-roles-registro',
  standalone: true,
  imports: [AlertComponent, CantidadPipe, AuditLogViewerComponent, DatosComponent, RegistroCabeceraComponent, RegistroComponent, SectionComponent, RecordTabsComponent, RolFormComponent, SkeletonComponent],
  templateUrl: './roles-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RolesRegistroComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  private readonly rolService = inject(RolService);
  private readonly toast = inject(ToastService);

  @ViewChild(RolFormComponent) private formulario?: RolFormComponent;

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly rol = signal<Rol | null>(null);
  private readonly permisoEditar = signal(false);
  protected readonly puedeEditar = computed(() => !this.nuevo && this.permisoEditar() && !this.rol()?.es_sistema);
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');

  protected readonly guardando = signal(false);
  private readonly permisoService = inject(PermisoService);
  private readonly grupos = signal<GrupoPermisos[] | null>(null);
  protected readonly permisosResumen = computed(() => {
    const grupos = this.grupos();
    if (grupos === null) return null;

    const seleccion = new Set(this.rol()?.permisos ?? []);
    const catalogo = gruposParaChecklist(grupos);
    const porModulo = catalogo.map((grupo) => ({
      id: grupo.id,
      etiqueta: grupo.etiqueta,
      acciones: grupo.opciones.filter((opcion) => seleccion.has(Number(opcion.id))).map((opcion) => opcion.etiqueta),
    })).filter((grupo) => grupo.acciones.length > 0);

    return {
      porModulo,
      asignados: porModulo.reduce((total, grupo) => total + grupo.acciones.length, 0),
      total: catalogo.reduce((total, grupo) => total + grupo.opciones.length, 0),
    };
  });
  protected readonly titulo = computed(() => this.rol()?.nombre ?? 'Nuevo rol');

  ngOnInit(): void {
    this.cargar();
    if (!this.nuevo) this.permisoService.agrupadosPorModulo().subscribe((grupos) => this.grupos.set(grupos));
  }

  protected cargar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.rolService.obtener(Number(this.id)).subscribe({
      next: ({ rol, permisos }) => {
        this.rol.set(rol);
        this.permisoEditar.set(permisos.editar);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected editar(): void {
    if (this.puedeEditar()) this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.guardando()) return;
    if (this.nuevo) {
      void this.router.navigate(['/roles']);
      return;
    }
    this.modo.set('lectura');
  }

  onGuardar(payload: RolFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion') return;
    if (this.nuevo) {
      this.crear(payload);
      return;
    }
    const rol = this.rol();
    if (!rol || !this.puedeEditar()) {
      return;
    }

    this.guardando.set(true);

    this.rolService.actualizar(rol.id, payload).subscribe({
      next: (actualizado) => {
        this.rol.set(actualizado);
        this.guardando.set(false);
        this.toast.success('Cambios guardados.');
        this.modo.set('lectura');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo guardar el rol.');
        }
      },
    });
  }

  private crear(payload: RolFormPayload): void {
    this.guardando.set(true);

    this.rolService.crear(payload).subscribe({
      next: (rol) => {
        this.guardando.set(false);
        this.toast.success('Rol creado.');
        this.router.navigate(['/roles', rol.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo crear el rol.');
        }
      },
    });
  }
}
