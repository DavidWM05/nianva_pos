import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { AltaRapidaProducto as CuerpoAltaRapida, AltaRapidaProductoApiService } from '@nianva/domain-inventario';
import { SesionActualService } from '@nianva/domain-sesion';
import { BtnEnviarComponent, CampoComponent, InputCantidadComponent, InputDineroComponent } from '@nianva/ui-forms';
import { ModalComponent } from '@nianva/ui-overlays';
import { BuscadorEntidad, EntidadSelectorComponent, ToastService, mensajeError } from '@nianva/ui-shared';
import { finalize, of } from 'rxjs';

import { BUSCADOR_CATEGORIA, BUSCADOR_UNIDAD_MEDIDA } from '../../../core/buscadores-entidad.tokens';
import { IntentoOperacion } from '../../../core/operaciones/intento-operacion';
import { ParametrosPrecioService } from '../precio-sugerido/parametros-precio.service';
import { PrecioSugeridoComponent } from '../precio-sugerido/precio-sugerido.component';
import { UnidadElegible, aUnidadesElegibles, etiquetaUnidad, idPorAbreviatura } from '../unidad-variante/unidades-variante';
import { AltaRapidaProductoService } from './alta-rapida-producto.service';

type Tipo = CuerpoAltaRapida['tipo'];

// Montado en la raíz: sin el proveedor de categorías (una prueba de App), el selector queda vacío.
const buscadorVacio: BuscadorEntidad = {
  buscar: () => of([]),
  obtener: (id: number) => of({ id, nombre: `#${id}` }),
};

/**
 * D4: modal de alta rápida (D16), montado una vez en la raíz. Nombre, tipo, código (el escaneado,
 * prellenado), precio con IVA, costo y, opcional, categoría. Un servicio pide el costo
 * prellenado en 0 y visible (decisión del responsable sobre D1). La existencia en tienda (D17)
 * solo aparece en el TPV, para un inventariable y con inventario.editar.
 */
@Component({
  selector: 'nucleo-alta-rapida-producto',
  imports: [
    FormsModule, MatButton, ModalComponent, CampoComponent, InputDineroComponent, InputCantidadComponent, BtnEnviarComponent,
    EntidadSelectorComponent, PrecioSugeridoComponent,
  ],
  templateUrl: './alta-rapida-producto.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AltaRapidaProductoComponent {
  private readonly servicio = inject(AltaRapidaProductoService);
  private readonly api = inject(AltaRapidaProductoApiService);
  private readonly sesion = inject(SesionActualService);
  private readonly toast = inject(ToastService);
  private intento = new IntentoOperacion();

  protected readonly buscadorCategoria = inject(BUSCADOR_CATEGORIA, { optional: true }) ?? buscadorVacio;
  /** D5: sin el catálogo de unidades no se ofrece la unidad y la variante nace en pieza. */
  private readonly buscadorUnidad = inject(BUSCADOR_UNIDAD_MEDIDA, { optional: true });
  private readonly parametros = inject(ParametrosPrecioService).parametros;
  protected readonly unidades = signal<UnidadElegible[]>([]);
  protected readonly unidad = signal<number | null>(null);
  protected readonly etiquetaUnidad = etiquetaUnidad;
  protected readonly peticion = this.servicio.pendiente;
  protected readonly nombre = signal('');
  protected readonly tipo = signal<Tipo>('inventariable');
  protected readonly codigo = signal('');
  protected readonly precio = signal<number | null>(null);
  protected readonly costo = signal<number | null>(null);
  protected readonly categoria = signal<number | null>(null);
  protected readonly existencia = signal<number | null>(null);
  protected readonly enviando = signal(false);
  protected readonly pideExistencia = computed(() => this.peticion()?.solicitud.conExistencia === true
    && this.tipo() === 'inventariable' && this.sesion.visible('inventario.editar'));
  protected readonly ayudaCosto = computed(() => (this.tipo() === 'servicio' ? 'Captura 0 si el servicio no tiene costo' : null));
  protected readonly completo = computed(() => this.nombre().trim() !== '' && this.precio() !== null && this.costo() !== null);

  constructor() {
    // Cada petición empieza limpia, con lo escaneado o buscado.
    effect(() => {
      const peticion = this.peticion();
      if (peticion === null) return;
      this.intento = new IntentoOperacion();
      this.nombre.set(peticion.solicitud.nombre ?? '');
      this.codigo.set(peticion.solicitud.codigo ?? '');
      this.tipo.set('inventariable');
      this.precio.set(null);
      this.costo.set(null);
      this.categoria.set(null);
      this.existencia.set(null);
      this.unidad.set(null);
      untracked(() => this.cargarUnidades());
    });
  }

  /** D5: la unidad nace con la del perfil del negocio, o pieza. */
  private cargarUnidades(): void {
    this.buscadorUnidad?.buscar('').subscribe({
      next: (lista) => {
        const unidades = aUnidadesElegibles(lista);
        this.unidades.set(unidades);
        this.unidad.set(idPorAbreviatura(unidades, this.parametros().unidadPorDefecto ?? 'pz'));
      },
      error: () => this.unidades.set([]),
    });
  }

  protected cambiarTipo(tipo: Tipo): void {
    this.tipo.set(tipo);
    if (tipo === 'servicio' && this.costo() === null) this.costo.set(0);
  }

  protected guardar(): void {
    const peticion = this.peticion();
    const precio = this.precio();
    const costo = this.costo();
    if (peticion === null || precio === null || costo === null || !this.completo() || this.enviando()) return;
    const existencia = this.pideExistencia() ? this.existencia() : null;
    const cuerpo: CuerpoAltaRapida = {
      nombre: this.nombre().trim(),
      tipo: this.tipo(),
      ...(this.codigo().trim() ? { codigo_barras: this.codigo().trim() } : {}),
      ...(this.categoria() === null ? {} : { categoria_id: this.categoria() }),
      precio_venta: precio,
      precio_compra: costo,
      ...(existencia === null || existencia <= 0 ? {} : { existencia }),
      ...(this.unidades().length === 0 ? {} : { unidad_medida_id: this.unidad() }),
    };
    this.enviando.set(true);
    this.intento.ejecutar(cuerpo, (llave) => this.api.crear(cuerpo, llave)).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: (producto) => peticion.resolver(producto),
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo dar de alta el producto.')),
    });
  }

  protected cancelar(): void {
    this.peticion()?.resolver(null);
  }
}
