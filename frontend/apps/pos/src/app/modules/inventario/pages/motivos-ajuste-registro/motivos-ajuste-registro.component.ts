import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { MotivoAjuste, MotivoAjustePayload, MotivoAjusteService } from '@nianva/domain-inventario';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import {
  AuditLogViewerComponent,
  DynamicFormComponent,
  DynamicFormField,
  RecordTabsComponent,
  ToastService,
} from '@nianva/ui-shared';
import { finalize } from 'rxjs';

/** Límites del cuerpo de la petición, leídos del contrato (UI-11b). */
const LIMITES = limitesDe('/inventario/motivos-ajuste', 'post');

const TIPOS = [
  { label: 'Merma: la existencia se perdió', value: 'merma' },
  { label: 'Ajuste: corrige la existencia', value: 'ajuste' },
];

/**
 * D28: alta y detalle de un motivo de ajuste, con el mismo registro que Departamentos. El
 * nombre llega al kardex como foto, así que renombrarlo no cambia los movimientos anteriores.
 */
@Component({
  selector: 'nucleo-motivos-ajuste-registro',
  standalone: true,
  imports: [
    AlertComponent, AuditLogViewerComponent, DatosComponent, DynamicFormComponent, RecordTabsComponent,
    RegistroCabeceraComponent, RegistroComponent, SectionComponent, SkeletonComponent,
  ],
  templateUrl: './motivos-ajuste-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MotivosAjusteRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(MotivoAjusteService);
  private readonly toast = inject(ToastService);

  @ViewChild(DynamicFormComponent) private formulario?: DynamicFormComponent;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly registro = signal<MotivoAjuste | null>(null);
  protected readonly titulo = computed(() => this.registro()?.nombre ?? 'Nuevo motivo de ajuste');
  protected readonly tipoTexto = computed(() => TIPOS.find(({ value }) => value === this.registro()?.tipo)?.label ?? '');
  private readonly permisoEditar = signal(false);
  protected readonly puedeEditar = computed(() => this.permisoEditar());
  protected readonly guardando = signal(false);
  protected readonly tabs = [{ label: 'Auditoría', icon: 'pi pi-history' }];
  protected readonly campos = computed<DynamicFormField[]>(() => {
    const actual = this.registro();
    return [
      { name: 'nombre', label: 'Nombre', type: 'text', defaultValue: actual?.nombre ?? '', limite: LIMITES.nombre },
      { name: 'tipo', label: 'Tipo', type: 'select', required: true, options: TIPOS, defaultValue: actual?.tipo ?? 'merma' },
    ];
  });

  ngOnInit(): void {
    if (!this.nuevo) this.reintentar();
  }

  reintentar(): void {
    if (this.id === null) return;
    this.estado.set('cargando');
    this.servicio.obtener(Number(this.id)).subscribe({
      next: ({ motivo, permisos }) => {
        this.registro.set(motivo);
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
    if (this.nuevo) void this.router.navigate(['/inventario/motivos-ajuste']);
    else this.modo.set('lectura');
  }

  protected guardar(valor: Record<string, unknown>): void {
    if (this.guardando() || this.modo() !== 'edicion' || (!this.nuevo && !this.puedeEditar())) return;
    const payload: MotivoAjustePayload = {
      nombre: String(valor['nombre'] ?? ''),
      tipo: valor['tipo'] === 'ajuste' ? 'ajuste' : 'merma',
    };
    const peticion = this.nuevo ? this.servicio.crear(payload) : this.servicio.actualizar(Number(this.id), payload);
    this.guardando.set(true);
    peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (guardado) => {
        this.toast.success(this.nuevo ? 'Motivo creado.' : 'Cambios guardados.');
        if (this.nuevo) void this.router.navigate(['/inventario/motivos-ajuste', guardado.id]);
        else {
          this.registro.set(guardado);
          this.modo.set('lectura');
        }
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error(this.nuevo ? 'No se pudo crear el motivo.' : 'No se pudo guardar el motivo.');
        }
      },
    });
  }
}
