import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { SkeletonComponent } from './skeleton/skeleton.component';

function render(forma: string): HTMLElement {
  const fixture = TestBed.createComponent(SkeletonComponent);
  fixture.componentRef.setInput('forma', forma);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SkeletonComponent formas compuestas', () => {
  it('pinta la fila de tabla', () => {
    const host = render('fila-tabla');
    expect(host.querySelector('.ui-skeleton__fila-tabla')?.children.length).toBe(4);
  });

  it('pinta la tarjeta de KPI', () => {
    expect(render('kpi').querySelector('.ui-skeleton__kpi')).not.toBeNull();
  });

  it('pinta el espacio de venta con lineas y carrito', () => {
    const host = render('espacio-venta');
    expect(host.querySelector('.ui-skeleton__espacio-lineas')).not.toBeNull();
    expect(host.querySelector('.ui-skeleton__espacio-carrito')).not.toBeNull();
  });
});
