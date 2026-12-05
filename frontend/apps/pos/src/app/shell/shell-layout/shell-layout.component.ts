import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ShellComponent } from '@nianva/ui-layout';
import { AvisosLicenciaComponent } from '../avisos-licencia/avisos-licencia.component';

import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { MenuUsuarioComponent } from '../menu-usuario/menu-usuario.component';
import { SidebarComponent } from '../sidebar/sidebar.component';

/**
 * Layout autenticado: sidebar + breadcrumbs + router-outlet de los
 * modulos. Vive detras de authGuard en app.routes.ts -- nunca se monta
 * (ni se descarga su bundle) para un usuario sin sesion confirmada, para
 * que la navegacion jamas se vea antes de autenticar.
 *
 * El marco responsivo (menu fijo en pantalla ancha, panel en angosta) lo
 * resuelve ui-shell de ui/layout (UI-04): este componente no tiene CSS.
 * UI19-I2: los avisos se proyectan debajo del encabezado, antes del contenido.
 */
@Component({
  selector: 'nucleo-pos-layout',
  standalone: true,
  imports: [AvisosLicenciaComponent, RouterOutlet, ShellComponent, SidebarComponent, BreadcrumbComponent, MenuUsuarioComponent],
  templateUrl: './shell-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellLayoutComponent {}
