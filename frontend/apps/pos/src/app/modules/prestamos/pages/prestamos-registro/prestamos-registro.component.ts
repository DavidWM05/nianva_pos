import { DatosComponent, RegistroCabeceraComponent, SectionComponent, TotalesComponent } from '@nianva/ui-layout';
import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';
import { PorcentajePipe, DineroPipe, FechaHoraPipe, FechaPipe } from '@nianva/ui-format';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInput } from '@angular/material/input';
import { PROVEEDORES_FECHA_ES_MX, fechaComoIso } from '@nianva/ui-report';
import { SkeletonComponent } from '@nianva/ui-feedback';
import {
  CampoComponent,
  InputDineroComponent,
  BtnEnviarComponent,
} from '@nianva/ui-forms';

import { ModalComponent } from '@nianva/ui-overlays';
import { MatButton } from '@angular/material/button';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AuditLogViewerComponent,
  RecordTabConfig,
  RecordTabsComponent,
  ToastService,
} from '@nianva/ui-shared';

import { Prestamo, PrestamoService } from '@nianva/domain-prestamos';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';

/**
 * Solo "crear" -- PrestamoController no tiene update() ni show(), asi que
 * no hay modo editar ni ruta de detalle (ver el docblock de PrestamoService).
 */
// Corrección UI-20 (H7f3): el alta y el detalle comparten el registro, sin edición de documentos guardados.
/**
 * Vista de registro (RecordTabsComponent, obligatorio -- CLAUDE.md §4).
 * Ya disponible desde que PrestamoController gano show() -- antes de eso
 * "Ver pagos" vivia como un dialogo en la lista (ver git history de
 * PrestamosListComponent).
 */
// Corrección UI-20 (H7f3): los datos del documento se muestran en el cuerpo y Auditoría queda en su propia pestaña.
@Component({
  selector: 'nucleo-prestamos-registro',
  standalone: true,
  providers: PROVEEDORES_FECHA_ES_MX,
  imports: [
    RegistroComponent,
    RegistroCabeceraComponent,
    SectionComponent,
    DatosComponent,
    LineasComponent,
    LineaCeldaDirectiva,
    DineroPipe,
    FechaHoraPipe,
    FechaPipe,
    PorcentajePipe,
    TotalesComponent,
    MatInput,
    MatDatepickerModule,
    SkeletonComponent,
    FormsModule,
    RecordTabsComponent,
    AuditLogViewerComponent,
    CampoComponent,
    InputDineroComponent,
    BtnEnviarComponent,
    ModalComponent,
    MatButton,
  ],
  templateUrl: './prestamos-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrestamosRegistroComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly prestamoService = inject(PrestamoService);
  private readonly toast = inject(ToastService);
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoPago = new IntentoOperacion();

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly cargando = signal(true);
  protected readonly prestamo = signal<Prestamo | null>(null);

  protected readonly puedePagar = computed(
    () => this.prestamo()?.estado === 'activo',
  );

  // -- Registrar pago --
  protected readonly mostrarRegistrarPago = signal(false);
  protected readonly montoPago = signal<number | null>(null);
  protected readonly pagando = signal(false);

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo: ModoRegistro = this.nuevo ? 'edicion' : 'lectura';

  protected readonly columnas: ColumnaLinea[] = [
    { campo: 'fecha', encabezado: 'Fecha' },
    { campo: 'monto', encabezado: 'Monto', alineacion: 'derecha' },
    { campo: 'notas', encabezado: 'Notas' },
  ];

  protected cancelar(): void {
    void this.router.navigate(['/prestamos']);
  }

  ngOnInit(): void {
    if (this.id !== null) this.cargar(Number(this.id));
  }

  abrirRegistrarPago(): void {
    this.montoPago.set(null);
    this.mostrarRegistrarPago.set(true);
  }

  cerrarRegistrarPago(): void {
    this.mostrarRegistrarPago.set(false);
  }

  confirmarRegistrarPago(): void {
    const prestamo = this.prestamo();
    const monto = this.montoPago();
    if (!prestamo || !monto || monto <= 0) return;

    this.pagando.set(true);

    this.intentoPago.ejecutar({ prestamo: prestamo.id, monto }, (llave) => this.prestamoService.registrarPago(prestamo.id, { monto }, llave)).subscribe({
      next: () => {
        this.pagando.set(false);
        this.mostrarRegistrarPago.set(false);
        this.toast.success('Pago registrado.');
        this.cargar(prestamo.id);
      },
      error: (error: HttpErrorResponse) => {
        this.pagando.set(false);
        const cuerpo = error.error as { message?: string } | undefined;
        this.toast.error(cuerpo?.message ?? 'No se pudo registrar el pago.');
      },
    });
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.prestamoService.obtener(id).subscribe({
      next: (prestamo) => {
        this.prestamo.set(prestamo);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  protected readonly referencia = signal('');
  protected readonly monto = signal<number | null>(null);
  protected readonly interes = signal<number | null>(null);
  protected readonly fechaPrestamo = signal<Date | null>(new Date());
  protected readonly fechaVencimiento = signal<Date | null>(null);
  protected readonly notas = signal('');
  protected readonly guardando = signal(false);

  crear(): void {
    if (!this.nuevo || this.guardando()) return;

    const monto = this.monto();
    const fechaPrestamo = fechaComoIso(this.fechaPrestamo());
    const fechaVencimiento = fechaComoIso(this.fechaVencimiento());
    if (!monto || monto <= 0 || !fechaPrestamo) return;

    this.guardando.set(true);

    this.prestamoService
      .crear({
        referencia: this.referencia() || null,
        monto,
        interes: this.interes() ?? 0,
        fecha_prestamo: fechaPrestamo,
        fecha_vencimiento: fechaVencimiento,
        notas: this.notas() || null,
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.toast.success('Préstamo registrado.');
          this.router.navigate(['/prestamos']);
        },
        error: (error: HttpErrorResponse) => {
          this.guardando.set(false);
          const cuerpo = error.error as { message?: string } | undefined;
          this.toast.error(
            cuerpo?.message ?? 'No se pudo registrar el préstamo.',
          );
        },
      });
  }
}
