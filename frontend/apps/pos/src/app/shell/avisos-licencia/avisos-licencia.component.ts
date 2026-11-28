import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { AlertComponent } from '@nianva/ui-feedback';
import { FechaHoraPipe } from '@nianva/ui-format';

@Component({
  selector: 'nucleo-avisos-licencia',
  standalone: true,
  imports: [AlertComponent, FechaHoraPipe, RouterLink],
  template: `
    @if (soloLectura()) {
      <ui-alert tono="peligro">
        Modo solo lectura: {{ motivo() }}. Puedes consultar, imprimir y exportar lo autorizado.
        <a routerLink="/configuracion" [queryParams]="{ tab: 'licencia' }">Ir a Licencia</a>
      </ui-alert>
    } @else if (graciaHasta(); as hasta) {
      <ui-alert tono="advertencia">
        La licencia está en periodo de gracia hasta {{ hasta | fechaHora }}. Puedes seguir operando; revisa la licencia.
        <a routerLink="/configuracion" [queryParams]="{ tab: 'licencia' }">Ir a Licencia</a>
      </ui-alert>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisosLicenciaComponent {
  private readonly sesion = inject(SesionActualService);

  protected readonly soloLectura = this.sesion.soloLectura;
  protected readonly graciaHasta = computed(() => this.sesion.licencia()?.gracia_hasta ?? null);
  protected readonly motivo = computed(() => this.textoMotivo(this.sesion.licencia()?.motivo ?? null));

  private textoMotivo(motivo: string | null): string {
    switch (motivo) {
      case 'revocada':
        return 'la licencia fue revocada por el emisor';
      case 'instancia_distinta':
        return 'la licencia pertenece a otra instalación';
      case 'token_invalido':
        return 'no se pudo verificar la licencia instalada';
      case 'gracia_agotada':
        return 'la gracia terminó';
      default:
        return 'la licencia no permite guardar cambios';
    }
  }
}
