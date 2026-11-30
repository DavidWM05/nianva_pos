import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, Router } from '@angular/router';
import { mensajeError } from '@nianva/ui-shared';
import { ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { CampoComponent } from '@nianva/ui-forms';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';

import { SucursalAdminService } from '@nianva/domain-administracion';
import { SucursalAdministracion as Sucursal, SucursalFormPayload } from '@nianva/domain-administracion';

/**
 * Registro unico de sucursal (UI-20): /sucursales/nuevo abre en edicion y /sucursales/:id
 * abre en lectura; Editar y Cancelar no recargan la pagina. Conserva las guardas y mensajes
 * de la pantalla anterior de crear/detalle.
 */
@Component({
  selector: 'nucleo-sucursal-registro',
  standalone: true,
  imports: [
    CampoComponent,
    DatosComponent,
    FormsModule,
    MatButton,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
  ],
  templateUrl: './sucursal-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SucursalRegistroComponent implements OnInit {
  private readonly servicio = inject(SucursalAdminService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly confirmar = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly sucursal = signal<Sucursal | null>(null);
  protected readonly cargando = signal(this.id !== null);
  protected readonly errorCarga = signal(false);
  protected readonly nombre = signal('');
  protected readonly direccion = signal('');
  protected readonly telefono = signal('');
  protected readonly guardando = signal(false);
  protected readonly errorMensaje = signal('');

  protected readonly titulo = computed(() => this.sucursal()?.nombre ?? 'Nueva sucursal');
  protected readonly metadatos = computed(() => {
    const actual = this.sucursal();
    return actual === null ? [] : [{ etiqueta: 'Estado', valor: actual.activo ? 'Activa' : 'Inactiva' }];
  });

  ngOnInit(): void {
    if (! this.nuevo) {
      this.cargar();
    }
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.servicio.obtener(Number(this.id)).subscribe({
      next: (sucursal) => {
        this.sucursal.set(sucursal);
        this.nombre.set(sucursal.nombre);
        this.direccion.set(sucursal.direccion ?? '');
        this.telefono.set(sucursal.telefono ?? '');
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.errorCarga.set(true);
      },
    });
  }

  protected editar(): void {
    this.errorMensaje.set('');
    this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.nuevo) {
      void this.router.navigate(['/sucursales']);
      return;
    }

    this.errorMensaje.set('');
    this.modo.set('lectura');
  }

  protected guardar(): void {
    if (this.nombre().trim() === '' || this.guardando()) {
      return;
    }

    const payload: SucursalFormPayload = {
      nombre: this.nombre().trim(),
      direccion: this.direccion().trim() || null,
      telefono: this.telefono().trim() || null,
    };

    this.guardando.set(true);
    this.errorMensaje.set('');

    if (this.nuevo) {
      this.servicio.crear(payload).subscribe({
        next: (sucursal) => {
          this.guardando.set(false);
          this.toast.success('Sucursal creada.');
          void this.router.navigate(['/sucursales', sucursal.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.guardando.set(false);
          this.errorMensaje.set(mensajeError(error, 'No se pudo crear la sucursal.'));
        },
      });
      return;
    }

    const actual = this.sucursal();
    if (actual === null) {
      this.guardando.set(false);
      return;
    }

    this.servicio.actualizar(actual.id, payload).subscribe({
      next: (sucursal) => {
        this.sucursal.set(sucursal);
        this.guardando.set(false);
        this.modo.set('lectura');
        this.toast.success('Sucursal guardada.');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);
        this.toast.error(mensajeError(error, 'No se pudo guardar la sucursal.'));
      },
    });
  }

  protected async cambiarEstado(): Promise<void> {
    const actual = this.sucursal();
    if (actual === null) {
      return;
    }

    const activar = ! actual.activo;
    const confirmado = await this.confirmar.confirm({
      header: activar ? 'Reactivar sucursal' : 'Desactivar sucursal',
      message: activar ? `¿Reactivar ${actual.nombre}?` : `¿Desactivar ${actual.nombre}?`,
      severity: activar ? 'info' : 'danger',
    });

    if (! confirmado) {
      return;
    }

    this.servicio.cambiarEstado(actual.id, activar).subscribe({
      next: (sucursal) => {
        this.sucursal.set(sucursal);
        this.toast.success(activar ? 'Sucursal reactivada.' : 'Sucursal desactivada.');
      },
      error: (error: HttpErrorResponse) =>
        this.toast.error(mensajeError(error, 'No se pudo cambiar el estado de la sucursal.')),
    });
  }
}
