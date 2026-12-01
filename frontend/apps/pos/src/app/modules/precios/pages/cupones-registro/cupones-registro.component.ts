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

import { CuponFormComponent } from '../../cupon-form/cupon-form.component';
import { Cupon, CuponFormPayload, CuponService } from '@nianva/domain-precios';

/**
 * Registro de cupones (UI-20), creado con ui-registro. /nuevo abre en edición y
 * /:id abre en lectura; Editar cambia a edición y Cancelar vuelve sin recargar.
 *
 * La carga y el guardado reales se conectan al servicio de dominio; el endpoint
 * declarado para esta pantalla es /precios/cupones.
 */
/**
 * Vista dedicada, no modal (ver el reporte del punto 1): cupon es una
 * entidad raiz. Mismo patron que ReglaPrecioCrearComponent.
 */
// H7e: la carga y el guardado se conectaron al servicio de dominio.
/**
 * Vista de registro de Cupon -- General (formulario, `readonly` sin
 * permiso de editar) + Auditoria (@defer on viewport). Mismo patron que
 * ReglaPrecioDetalleComponent.
 */
// H7e: Datos generales va en el cuerpo y solo queda la pestaña Auditoría.
@Component({
  selector: 'nucleo-cupones-registro',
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
    CuponFormComponent,
    AuditLogViewerComponent,
  ],
  templateUrl: './cupones-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CuponesRegistroComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly cuponService = inject(CuponService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  @ViewChild(CuponFormComponent) private formulario?: CuponFormComponent;

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly cupon = signal<Cupon | null>(null);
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

    this.cuponService.obtener(id).subscribe({
      next: ({ cupon, permisos }) => {
        this.cupon.set(cupon);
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
      void this.router.navigate(['/precios/cupones']);
      return;
    }
    this.modo.set('lectura');
  }

  onGuardar(payload: CuponFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion') return;
    if (this.nuevo) {
      this.crear(payload);
      return;
    }
    if (!this.puedeEditar()) return;
    const cupon = this.cupon();
    if (!cupon) {
      return;
    }

    this.guardando.set(true);

    this.cuponService.actualizar(cupon.id, payload).subscribe({
      next: (actualizado) => {
        this.cupon.set(actualizado);
        this.guardando.set(false);
        this.modo.set('lectura');
        this.toast.success('Cambios guardados.');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo guardar el cupón.');
        }
      },
    });
  }

  private crear(payload: CuponFormPayload): void {
    this.guardando.set(true);

    this.cuponService.crear(payload).subscribe({
      next: (cupon) => {
        this.guardando.set(false);
        this.toast.success('Cupón creado.');
        this.router.navigate(['/precios/cupones', cupon.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo crear el cupón.');
        }
      },
    });
  }
}
