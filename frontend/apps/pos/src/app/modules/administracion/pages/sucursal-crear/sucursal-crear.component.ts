import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastService } from '@nianva/ui-feedback';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { mensajeError } from '@nianva/ui-shared';

import { SucursalAdminService } from '@nianva/domain-administracion';
import { SucursalFormPayload } from '@nianva/domain-administracion';

@Component({
  selector: 'nucleo-sucursal-crear',
  standalone: true,
  imports: [BtnEnviarComponent, CampoComponent, FormsModule, PageComponent, PageHeaderComponent],
  templateUrl: './sucursal-crear.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SucursalCrearComponent {
  private readonly servicio = inject(SucursalAdminService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly nombre = signal('');
  protected readonly direccion = signal('');
  protected readonly telefono = signal('');
  protected readonly enviando = signal(false);
  protected readonly error = signal('');

  protected guardar(): void {
    if (this.nombre().trim() === '' || this.enviando()) return;
    const payload: SucursalFormPayload = {
      nombre: this.nombre().trim(),
      direccion: this.direccion().trim() || null,
      telefono: this.telefono().trim() || null,
    };
    this.enviando.set(true);
    this.servicio.crear(payload).subscribe({
      next: (sucursal) => {
        this.enviando.set(false);
        this.toast.success('Sucursal creada.');
        void this.router.navigate(['/sucursales', sucursal.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(mensajeError(error, 'No se pudo crear la sucursal.'));
      },
    });
  }
}
