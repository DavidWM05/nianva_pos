import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { PantallaService } from '@nianva/ui-layout';
import { afterEach, describe, expect, it } from 'vitest';

import { ModalComponent } from './modal/modal.component';

// UI19-H5-5: si la vista que contiene el modal se destruye con el diálogo abierto (por ejemplo, la
// venta pasa a su confirmación), el overlay no puede quedar huérfano: deja el resto de la página
// con aria-hidden y fuera del alcance del teclado y del lector de pantalla.
@Component({
  standalone: true,
  imports: [ModalComponent],
  template: `
    @if (mostrar()) {
      <ui-modal [visible]="true" titulo="Cobro">
        <p class="contenido">Contenido</p>
      </ui-modal>
    } @else {
      <h2 class="siguiente">Venta registrada</h2>
    }
  `,
})
class HostConModalDestruible {
  readonly mostrar = signal(true);
}

describe('ModalComponent destruido con el diálogo abierto', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('cierra su diálogo y no deja la página con aria-hidden', async () => {
    await TestBed.configureTestingModule({
      imports: [HostConModalDestruible],
      providers: [provideAnimationsAsync(), { provide: PantallaService, useValue: { angosta: signal(false).asReadonly() } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostConModalDestruible);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();

    fixture.componentInstance.mostrar.set(false);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolver) => setTimeout(resolver, 300));
    fixture.detectChanges();

    expect(document.querySelector('[role="dialog"]')).toBeNull();
    const siguiente = document.querySelector('.siguiente');
    expect(siguiente).not.toBeNull();
    expect(siguiente?.closest('[aria-hidden="true"]')).toBeNull();
  });
});
