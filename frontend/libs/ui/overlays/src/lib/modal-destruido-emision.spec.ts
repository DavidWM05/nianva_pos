import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { PantallaService } from '@nianva/ui-layout';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ModalComponent } from './modal/modal.component';

@Component({
  standalone: true,
  imports: [ModalComponent],
  template: `
    @if (mostrar()) {
      <ui-modal [visible]="true" titulo="Aviso" (cerrado)="cerrados = cerrados + 1">
        <p>Contenido</p>
      </ui-modal>
    }
  `,
})
class HostConEmision {
  readonly mostrar = signal(true);
  cerrados = 0;
}

describe('ModalComponent destruido con el diálogo abierto', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('no emite cerrado después de destruirse', async () => {
    await TestBed.configureTestingModule({
      imports: [HostConEmision],
      providers: [provideAnimationsAsync(), { provide: PantallaService, useValue: { angosta: signal(false).asReadonly() } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(HostConEmision);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    const modal = fixture.debugElement.query(By.directive(ModalComponent)).componentInstance as ModalComponent;
    const emitidos = vi.fn();
    modal.cerrado.subscribe(emitidos);

    fixture.componentInstance.mostrar.set(false);
    fixture.detectChanges();
    (modal as unknown as { dialogRef: unknown }).dialogRef = { close: vi.fn() };
    modal['cerrar']();
    await fixture.whenStable();
    await new Promise((resolver) => setTimeout(resolver, 300));

    expect(fixture.componentInstance.cerrados).toBe(0);
    expect(emitidos).not.toHaveBeenCalled();
  });
});
