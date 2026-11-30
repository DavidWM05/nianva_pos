import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { REGISTRO_NAVEGACION } from './registro-navegacion';
import { TituloDesdeRegistro } from './titulo-desde-registro';

@Component({ standalone: true, template: '' })
class VaciaComponent {}

describe('TituloDesdeRegistro con la marca del producto', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'detalle', title: 'Detalle de producto', component: VaciaComponent },
          { path: 'sin-titulo', component: VaciaComponent },
        ]),
        { provide: TitleStrategy, useClass: TituloDesdeRegistro },
        { provide: REGISTRO_NAVEGACION, useValue: [] },
      ],
    });
  });

  async function navegar(url: string): Promise<string> {
    await TestBed.inject(Router).navigateByUrl(url);

    return TestBed.inject(Title).getTitle();
  }

  it('antepone la marca a una ruta con title propio', async () => {
    expect(await navegar('/detalle')).toBe('Nianva POS · Detalle de producto');
  });

  it('sin title propio deja la marca', async () => {
    expect(await navegar('/sin-titulo')).toBe('Nianva POS');
  });
});
