import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatDialog, MatDialogRef, MatDialogState } from '@angular/material/dialog';
import { FormActionsComponent, PantallaService } from '@nianva/ui-layout';

import { claseOverlay, TamanoOverlay } from '../overlay.types';

@Component({
  selector: 'ui-modal',
  standalone: true,
  imports: [FormActionsComponent, MatIconButton],
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.scss', '../overlays.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'alEscape($event)',
  },
})
export class ModalComponent {
  readonly visible = model(false);
  readonly titulo = input('');
  readonly tamano = input<TamanoOverlay>('md');
  readonly cerrado = output<void>();

  protected readonly pantalla = inject(PantallaService);
  protected readonly clase = computed(() => claseOverlay('ui-modal', this.tamano(), this.pantalla.angosta()));
  private readonly plantilla = viewChild.required<TemplateRef<unknown>>('plantilla');
  private readonly dialog = inject(MatDialog);
  private dialogRef: MatDialogRef<unknown> | null = null;
  private cerrandoPorUsuario = false;
  private destruido = false;

  constructor() {
    effect(() => {
      const visible = this.visible();
      untracked(() => {
        if (visible) {
          this.abrir();
        } else {
          this.dialogRef?.close();
        }
      });
    });
    // UI19-H5-5: si la vista que contiene el modal se destruye con el diálogo abierto, el overlay
    // no puede quedar huérfano tapando la página con aria-hidden.
    inject(DestroyRef).onDestroy(() => {
      this.destruido = true;
      this.dialogRef?.close();
    });
  }

  protected alEscape(evento: Event): void {
    // Un overlay abierto dentro del modal (matDatepicker, mat-select) atiende Escape antes y
    // marca el evento con preventDefault: ese Escape es suyo y no debe cerrar el formulario.
    if (evento.defaultPrevented) {
      return;
    }

    this.cerrar();
  }

  protected cerrar(): void {
    const ref = this.dialogRef;

    if (!ref || this.destruido) {
      return;
    }

    this.cerrandoPorUsuario = true;
    this.visible.set(false);
    this.cerrado.emit();
    ref.close();
  }

  private abrir(): void {
    // TPV-A4b: un diálogo que aún se cierra no cuenta como abierto; si el modal vuelve a ser
    // visible en ese momento (una segunda autorización en seguida), se abre uno nuevo.
    if (this.dialogRef?.getState() === MatDialogState.OPEN) {
      return;
    }

    this.cerrandoPorUsuario = false;
    const ref = this.dialog.open(this.plantilla(), {
      ariaLabel: this.titulo() || 'Diálogo',
      autoFocus: 'first-tabbable',
      maxWidth: '100vw',
      panelClass: this.clase().split(' '),
      restoreFocus: true,
    });

    this.dialogRef = ref;

    ref.afterClosed().subscribe(() => {
      if (this.destruido) {
        this.dialogRef = null;

        return;
      }
      // Si ya se abrió otro diálogo, el cierre de este no cambia la visibilidad ni avisa.
      if (this.dialogRef !== ref) {
        return;
      }
      const emitirCerrado = !this.cerrandoPorUsuario;
      this.dialogRef = null;
      this.cerrandoPorUsuario = false;
      if (this.visible()) {
        this.visible.set(false);
      }
      if (emitirCerrado) {
        this.cerrado.emit();
      }
    });
  }
}
