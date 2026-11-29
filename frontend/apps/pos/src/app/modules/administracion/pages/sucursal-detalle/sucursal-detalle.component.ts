import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute } from '@angular/router';
import { ConfirmDialogService, RecordTabConfig, RecordTabsComponent, ToastService } from '@nianva/ui-shared';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { mensajeError } from '@nianva/ui-shared';

import { SucursalAdminService } from '@nianva/domain-administracion';
import { SucursalAdministracion as Sucursal, SucursalFormPayload } from '@nianva/domain-administracion';

@Component({
  selector: 'nucleo-sucursal-detalle',
  standalone: true,
  imports: [BtnEnviarComponent, CampoComponent, FormsModule, MatButton, PageComponent, PageHeaderComponent, RecordTabsComponent],
  templateUrl: './sucursal-detalle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SucursalDetalleComponent implements OnInit {
  private readonly servicio = inject(SucursalAdminService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly confirmar = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);

  protected readonly tabs: RecordTabConfig[] = [{ label: 'General', icon: 'pi pi-building' }];
  protected readonly sucursal = signal<Sucursal | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal(false);
  protected readonly nombre = signal('');
  protected readonly direccion = signal('');
  protected readonly telefono = signal('');
  protected readonly guardando = signal(false);

  ngOnInit(): void { this.cargar(); }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.servicio.obtener(Number(this.ruta.snapshot.paramMap.get('id'))).subscribe({
      next: (sucursal) => { this.sucursal.set(sucursal); this.nombre.set(sucursal.nombre); this.direccion.set(sucursal.direccion ?? ''); this.telefono.set(sucursal.telefono ?? ''); this.cargando.set(false); },
      error: () => { this.cargando.set(false); this.error.set(true); },
    });
  }

  protected guardar(): void {
    const actual = this.sucursal();
    if (!actual || this.guardando()) return;
    const payload: SucursalFormPayload = { nombre: this.nombre().trim(), direccion: this.direccion().trim() || null, telefono: this.telefono().trim() || null };
    this.guardando.set(true);
    this.servicio.actualizar(actual.id, payload).subscribe({
      next: (sucursal) => { this.sucursal.set(sucursal); this.guardando.set(false); this.toast.success('Sucursal guardada.'); },
      error: (error: HttpErrorResponse) => { this.guardando.set(false); this.toast.error(mensajeError(error, 'No se pudo guardar la sucursal.')); },
    });
  }

  protected async cambiarEstado(): Promise<void> {
    const actual = this.sucursal();
    if (!actual) return;
    const activar = !actual.activo;
    if (!await this.confirmar.confirm({ header: activar ? 'Reactivar sucursal' : 'Desactivar sucursal', message: activar ? `¿Reactivar ${actual.nombre}?` : `¿Desactivar ${actual.nombre}?`, severity: activar ? 'info' : 'danger' })) return;
    this.servicio.cambiarEstado(actual.id, activar).subscribe({
      next: (sucursal) => { this.sucursal.set(sucursal); this.toast.success(activar ? 'Sucursal reactivada.' : 'Sucursal desactivada.'); },
      error: (error: HttpErrorResponse) => this.toast.error(mensajeError(error, 'No se pudo cambiar el estado de la sucursal.')),
    });
  }
}
