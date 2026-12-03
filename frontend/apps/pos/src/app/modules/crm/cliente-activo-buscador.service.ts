import { Injectable } from '@angular/core';
import { ClienteBuscadorService } from './cliente-buscador.service';

@Injectable({ providedIn: 'root' })
export class ClienteActivoBuscadorService extends ClienteBuscadorService {
  protected override readonly filtroActivo = '1';
}
