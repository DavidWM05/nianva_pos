import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ImportacionCatalogoComponent } from './importacion-catalogo.component';

describe('ImportacionCatalogoComponent', () => {
  it('muestra los cuatro pasos y mantiene Aplicar deshabilitado sin vista previa', async () => {
    await TestBed.configureTestingModule({
      imports: [ImportacionCatalogoComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
    const fixture = TestBed.createComponent(ImportacionCatalogoComponent);
    fixture.detectChanges();
    const pantalla: HTMLElement = fixture.nativeElement;

    for (const titulo of ['Descargar plantilla', 'Subir archivo', 'Vista previa', 'Aplicar']) {
      expect(pantalla.textContent).toContain(titulo);
    }
    const aplicar = Array.from(pantalla.querySelectorAll('button')).find((boton) => boton.textContent?.trim() === 'Aplicar');
    expect(aplicar?.disabled).toBe(true);
  });

  it('bloquea la fila con errores, valida el archivo corregido y aplica con idempotencia', async () => {
    await TestBed.configureTestingModule({
      imports: [ImportacionCatalogoComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(ImportacionCatalogoComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const pantalla: HTMLElement = fixture.nativeElement;
    const cargar = (nombre: string) => {
      const input = pantalla.querySelector<HTMLInputElement>('input[type="file"]');
      if (!input) throw new Error('Sin archivo');
      const archivo = new File(['nombre,costo\nCopias,0\n'], nombre);
      Object.defineProperty(input, 'files', { configurable: true, value: { item: () => archivo } });
      input.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      boton('Validar archivo').click();
      const peticion = http.expectOne((p) => p.url.endsWith('/productos/importacion'));
      expect(peticion.request.body.get('archivo')).toBe(archivo);
      return peticion;
    };
    const boton = (texto: string) => {
      const encontrado = Array.from(pantalla.querySelectorAll('button')).find((elemento) => elemento.textContent?.trim() === texto);
      if (!encontrado) throw new Error('Sin botón ' + texto);
      return encontrado;
    };
    const previa = {
      id: '01HF7QAT00E3PJKM8X3AAPF09Y', estado: 'vista_previa',
      resumen: { crear: 1, actualizar: 0, omitir: 0, categorias: [], departamentos: [], avisos: [] },
    };
    cargar('con-error.csv').flush({ data: { ...previa, errores: [{ fila: 2, columna: 'costo', mensaje: 'Costo obligatorio' }] } });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Costo obligatorio');
    expect(boton('Aplicar').disabled).toBe(true);

    cargar('corregido.csv').flush({ data: { ...previa, errores: [] } });
    fixture.detectChanges();
    expect(boton('Aplicar').disabled).toBe(false);
    boton('Aplicar').click();
    const aplicar = http.expectOne((p) => p.url.endsWith('/' + previa.id + '/aplicar'));
    expect(aplicar.request.headers.get('Idempotency-Key')).toMatch(/^[0-9A-Z]{26}$/);
    aplicar.flush({ data: { ...previa, estado: 'aplicada', errores: [] } });
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('Importación aplicada.');
    expect(boton('Aplicar').disabled).toBe(true);
    http.verify();
  });
});
