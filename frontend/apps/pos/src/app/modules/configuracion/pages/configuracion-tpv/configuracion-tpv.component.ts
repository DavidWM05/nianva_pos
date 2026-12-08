import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent } from '@nianva/ui-layout';

import { ConfiguradorTpvComponent } from '../../configurador-tpv/configurador-tpv.component';
import { OrdenMetodosPagoComponent } from '../../orden-metodos-pago/orden-metodos-pago.component';

@Component({
  selector: 'nucleo-configuracion-tpv',
  imports: [PageHeaderComponent, ConfiguradorTpvComponent, OrdenMetodosPagoComponent],
  template: `
    <ui-page-header clave="configuracion-tpv" subtitulo="Configuración del punto de venta del negocio" />
    <nucleo-configurador-tpv />
    <nucleo-orden-metodos-pago />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracionTpvComponent {}
