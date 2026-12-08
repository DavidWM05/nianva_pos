import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialogHostComponent, ToastHostComponent } from '@nianva/ui-shared';

import { AvisoInactividadComponent } from './auth/aviso-inactividad/aviso-inactividad.component';
import { BloqueoSesionComponent } from './auth/bloqueo-sesion/bloqueo-sesion.component';
import { BloqueoSesionService } from './auth/bloqueo-sesion.service';
import { AutorizacionSupervisorHostComponent } from './core/supervisor/autorizacion-supervisor-host.component';
import { AltaRapidaProductoComponent } from './modules/inventario/alta-rapida/alta-rapida-producto.component';

/**
 * Raiz de la app -- deliberadamente NO conoce el sidebar/breadcrumb (ver
 * ShellLayoutComponent): el shell de navegacion solo se monta detras de
 * authGuard, para que nunca se vea antes de confirmar la sesion. Login,
 * 2FA y reset de password son paginas de pantalla completa, hermanas del
 * shell, no hijas de el.
 */
@Component({
  selector: 'nucleo-root',
  standalone: true,
  imports: [RouterOutlet, AltaRapidaProductoComponent, AutorizacionSupervisorHostComponent, AvisoInactividadComponent, BloqueoSesionComponent, ConfirmDialogHostComponent, ToastHostComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly bloqueo = inject(BloqueoSesionService);
}
