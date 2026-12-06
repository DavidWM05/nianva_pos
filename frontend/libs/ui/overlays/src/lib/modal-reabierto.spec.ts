import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { PantallaService } from '@nianva/ui-layout';
import { afterEach, describe, expect, it } from 'vitest';

import { ModalComponent } from './modal/modal.component';

// TPV-A4b: el diálogo de supervisor se cierra al autorizar el descuento y el servidor pide en
// seguida la autorización del crédito. Si el modal vuelve a ser visible mientras su diálogo
// anterior aún se cierra, debe abrir uno nuevo, no tomar el cierre del anterior como cancelación.
@Component({
  standalone: true,
  imports: [ModalComponent],
  template: `
    <ui-modal
      [visible]="visible()"
      (visibleChange)="visible.set($event)"
      (cerrado)="cerrado.set(cerrado() + 1)"
      titulo="Autorización"
    >
      <p class="contenido">{{ texto() }}</p>
    </ui-modal>
  `,
})
class HostModalReabierto {
  readonly visible = signal(true);
  readonly texto = signal('Primera solicitud');
  readonly cerrado = signal(0);
}

describe('ModalComponent reabierto mientras se cierra', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('abre un diálogo nuevo y no emite el cierre del anterior', async () => {
    await TestBed.configureTestingModule({
      imports: [HostModalReabierto],
      providers: [provideAnimationsAsync(), { provide: PantallaService, useValue: { angosta: signal(false).asReadonly() } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostModalReabierto);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    const host = fixture.componentInstance;
    host.visible.set(false);
    fixture.detectChanges();
    host.texto.set('Segunda solicitud');
    host.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolver) => setTimeout(resolver, 300));
    fixture.detectChanges();

    expect(host.visible()).toBe(true);
    expect(host.cerrado()).toBe(0);
    const dialogos = document.querySelectorAll('[role="dialog"]');
    expect(dialogos).toHaveLength(1);
    expect(dialogos[0].textContent).toContain('Segunda solicitud');
  });
});
