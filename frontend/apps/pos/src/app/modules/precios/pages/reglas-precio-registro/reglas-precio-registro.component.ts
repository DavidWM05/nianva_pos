import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { CantidadPipe, DineroPipe, FechaPipe, PorcentajePipe } from '@nianva/ui-format';
import {
  AlertComponent,
  SkeletonComponent,
  ToastService,
} from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AuditLogViewerComponent,
  RecordTabConfig,
  RecordTabsComponent,
} from '@nianva/ui-shared';

import { ReglaPrecioFormComponent } from '../../regla-precio-form/regla-precio-form.component';
import { ReglaPrecio, ReglaPrecioFormPayload, ReglaPrecioService } from '@nianva/domain-precios';

/**
 * Registro de reglas-precio (UI-20), creado con ui-registro. /nuevo abre en edición y
 * /:id abre en lectura; Editar cambia a edición y Cancelar vuelve sin recargar.
 *
 * La carga y el guardado reales se conectan al servicio de dominio; el endpoint
 * declarado para esta pantalla es /precios/reglas.
 */
/**
 * Vista dedicada, no modal (ver el reporte del punto 1): regla de precio
 * es una entidad raiz. Mismo patron que ProductoCrearComponent/
 * ClienteCrearComponent.
 */
// H7e: la carga y el guardado se conectaron al servicio de dominio.
/**
 * Vista de registro de Regla de precio -- General (formulario, `readonly`
 * sin permiso de editar, ver el reporte del punto 1) + Auditoria
 * (@defer on viewport). Mismo patron que ProductoDetalleComponent/
 * ClienteDetalleComponent.
 */
// H7e: Datos generales va en el cuerpo y solo queda la pestaña Auditoría.
@Component({
  selector: 'nucleo-reglas-precio-registro',
  standalone: true,
  imports: [
    RegistroComponent,
    RegistroCabeceraComponent,
    SectionComponent,
    DatosComponent,
    CantidadPipe,
    DineroPipe,
    FechaPipe,
    PorcentajePipe,
    AlertComponent,
    SkeletonComponent,
    RecordTabsComponent,
    ReglaPrecioFormComponent,
    AuditLogViewerComponent,
  ],
  templateUrl: './reglas-precio-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReglasPrecioRegistroComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly reglaPrecioService = inject(ReglaPrecioService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  @ViewChild(ReglaPrecioFormComponent)
  private formulario?: ReglaPrecioFormComponent;

  protected readonly tipos = { porcentaje: 'Porcentaje', monto_fijo: 'Monto fijo', nxm: 'N×M', bundle: 'Paquete' };
  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly regla = signal<ReglaPrecio | null>(null);
  protected readonly puedeEditar = signal(false);
  protected readonly nuevo = this.route.snapshot.paramMap.get('id') === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = computed(() =>
    !this.nuevo && this.cargando() ? 'cargando' : this.error() ? 'error' : 'listo',
  );
  protected readonly cargando = signal(true);

  protected readonly guardando = signal(false);

  protected readonly error = signal(false);

  ngOnInit(): void {
    if (!this.nuevo) this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.reglaPrecioService.obtener(id).subscribe({
      next: ({ regla, permisos }) => {
        this.regla.set(regla);
        this.puedeEditar.set(permisos.editar);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.error.set(true);
      },
    });
  }

  protected editar(): void {
    if (this.puedeEditar()) this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.nuevo) {
      void this.router.navigate(['/precios/reglas']);
      return;
    }
    this.modo.set('lectura');
  }

  onGuardar(payload: ReglaPrecioFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion') return;
    if (this.nuevo) {
      this.crear(payload);
      return;
    }
    if (!this.puedeEditar()) return;
    const regla = this.regla();
    if (!regla) {
      return;
    }

    this.guardando.set(true);

    this.reglaPrecioService.actualizar(regla.id, payload).subscribe({
      next: (actualizada) => {
        this.regla.set(actualizada);
        this.guardando.set(false);
        this.modo.set('lectura');
        this.toast.success('Cambios guardados.');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo guardar la regla de precio.');
        }
      },
    });
  }

  private crear(payload: ReglaPrecioFormPayload): void {
    this.guardando.set(true);

    this.reglaPrecioService.crear(payload).subscribe({
      next: (regla) => {
        this.guardando.set(false);
        this.toast.success('Regla de precio creada.');
        this.router.navigate(['/precios/reglas', regla.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo crear la regla de precio.');
        }
      },
    });
  }
}
