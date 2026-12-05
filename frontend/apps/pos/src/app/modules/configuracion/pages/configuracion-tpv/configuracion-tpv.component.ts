import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent } from '@nianva/ui-layout';

import { ConfiguradorTpvComponent } from '../../configurador-tpv/configurador-tpv.component';

@Component({
  selector: 'nucleo-configuracion-tpv',
  imports: [PageHeaderComponent, ConfiguradorTpvComponent],
  template: `
    <ui-page-header clave="configuracion-tpv" subtitulo="Configuración del punto de venta del negocio" />
    <nucleo-configurador-tpv />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracionTpvComponent {}
