import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MarcaComponent } from '@nianva/ui-layout';

/** Marco de dos paneles de autenticacion (R2/DR7): visual a la izquierda, formulario a la derecha. */
@Component({
  selector: 'nucleo-auth-frame',
  standalone: true,
  imports: [MarcaComponent],
  styleUrl: '../../../../../../libs/ui/layout/src/styles/auth.scss',
  templateUrl: './auth-frame.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthFrameComponent {}
