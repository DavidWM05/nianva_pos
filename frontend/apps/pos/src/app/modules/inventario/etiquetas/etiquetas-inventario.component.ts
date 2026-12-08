import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { PresentacionService, ProductoService, type Presentacion, type Producto, type ProductoVariante } from '@nianva/domain-inventario';
import { PrecioEscalonService } from '@nianva/domain-precios';
import { SesionActualService } from '@nianva/domain-sesion';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { CantidadPipe } from '@nianva/ui-format';
import { PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { EtiquetasComponent, ImpresionService, prepararEtiquetas, type FormatoEtiquetas } from '@nianva/ui-print';
import { EntidadSelectorComponent, ToastService, mensajeError } from '@nianva/ui-shared';
import { firstValueFrom, forkJoin, of } from 'rxjs';

import { BUSCADOR_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { etiquetasDeCompra, type LineaEtiquetaProducto } from './etiquetas-compra';

@Component({
  selector: 'nucleo-etiquetas-inventario',
  imports: [FormsModule, RouterLink, BtnEnviarComponent, CampoComponent, PageHeaderComponent, SectionComponent, EtiquetasComponent, EntidadSelectorComponent, CantidadPipe],
  templateUrl: './etiquetas-inventario.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtiquetasInventarioComponent {
  private readonly router = inject(Router);
  private readonly productoService = inject(ProductoService);
  private readonly presentacionService = inject(PresentacionService);
  private readonly precioEscalon = inject(PrecioEscalonService);
  private readonly impresion = inject(ImpresionService);
  private readonly sesion = inject(SesionActualService);
  private readonly toast = inject(ToastService);
  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly producto = signal<Producto | null>(null);
  protected readonly variante = signal<ProductoVariante | null>(null);
  protected readonly presentaciones = signal<Presentacion[]>([]);
  protected readonly presentacion = signal<Presentacion | null>(null);
  protected readonly cantidad = signal(1);
  protected readonly codigo = signal('');
  protected readonly cargando = signal(false);
  protected readonly automatico = signal(false);
  protected readonly agrupadas = signal(false);
  protected readonly mostrarMayoreo = signal(false);
  protected readonly formato = signal<FormatoEtiquetas>('carta');
  protected readonly lineas = signal<LineaEtiquetaProducto[]>(this.desdeCompra());
  protected readonly puedeMayoreo = this.sesion.visible('reglas_precio.ver', undefined, 'cupones_promociones_mayoreo');
  protected readonly puedeGenerar = computed(() => this.automatico() && this.sesion.visible('inventario.editar') && !this.sesion.soloLectura());
  protected readonly plan = computed(() => prepararEtiquetas(
    this.mostrarMayoreo() ? this.lineas() : this.lineas().map((linea) => ({ ...linea, mayoreo: undefined })),
    this.agrupadas(),
  ));
  private solicitud = 0;

  constructor() {
    inject(ConfiguracionService).publica(true).subscribe({ next: (datos) => this.automatico.set(datos.codigo_barras_automatico), error: () => undefined });
  }

  protected async buscarCodigo(): Promise<void> {
    const codigo = this.codigo().trim();
    if (!codigo || this.cargando()) return;
    await this.cargar(async () => {
      const pagina = await firstValueFrom(this.productoService.listar({ first: 0, rows: 25, sortField: '', sortOrder: 1, filters: {} }, codigo));
      const candidatos = await firstValueFrom(pagina.data.length
        ? forkJoin(pagina.data.map(({ id }) => this.productoService.obtener(id)))
        : of([]));
      for (const { producto } of candidatos) {
        const variante = producto.variantes?.find((fila) => fila.codigo_barras === codigo);
        if (!variante) continue;
        this.producto.set(producto);
        await this.elegirVariante(variante);
        this.codigo.set('');
        return;
      }
      this.toast.error('No se encontró una variante con ese código.');
    });
  }

  protected async elegirProducto(id: number | null): Promise<void> {
    const solicitud = ++this.solicitud;
    this.producto.set(null);
    this.variante.set(null);
    if (id === null) return;

    await this.cargar(async () => {
      const { producto } = await firstValueFrom(this.productoService.obtener(id));
      if (solicitud !== this.solicitud) return;
      this.producto.set(producto);
      await this.elegirVariante(producto.variantes?.length === 1 ? producto.variantes[0] : null);
    });
  }

  protected async elegirVariante(variante: ProductoVariante | null): Promise<void> {
    this.variante.set(variante);
    this.presentacion.set(null);
    this.presentaciones.set([]);
    if (!variante) return;

    try {
      const opciones = await firstValueFrom(this.presentacionService.listar(variante.id));
      if (this.variante() === variante) this.presentaciones.set(opciones);
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudieron consultar las presentaciones.'));
    }
  }

  protected async agregar(): Promise<void> {
    const producto = this.producto();
    const variante = this.variante();
    const cantidad = this.cantidad();
    if (!producto || !variante || !Number.isSafeInteger(cantidad) || cantidad <= 0) return;
    const linea = etiquetasDeCompra(producto, variante, cantidad);
    const presentacion = this.presentacion();
    if (presentacion) {
      linea.nombre += ' · ' + presentacion.nombre;
      linea.codigo = presentacion.codigo_barras;
      linea.precio = presentacion.precio_con_iva ?? null;
      linea.presentacionId = presentacion.id;
    }

    await this.cargar(async () => {
      if (this.puedeMayoreo && !presentacion) {
        const escalones = await firstValueFrom(this.precioEscalon.listar(variante.id));
        const escalon = escalones[0];
        if (escalon) linea.mayoreo = { desde: escalon.cantidad_minima, precio: escalon.precio };
      }
      this.lineas.update((filas) => [...filas, linea]);
    });
  }

  protected async generar(linea: LineaEtiquetaProducto): Promise<void> {
    if (!this.puedeGenerar() || linea.codigo) return;
    await this.cargar(async () => {
      const variante = await firstValueFrom(this.productoService.actualizarVariante(linea.varianteId, { generar_codigo_barras: true }));
      this.lineas.update((filas) => filas.map((item) => item === linea ? { ...item, codigo: variante.codigo_barras } : item));
    });
  }

  protected quitar(indice: number): void {
    this.lineas.update((filas) => filas.filter((_, posicion) => posicion !== indice));
  }

  protected imprimir(): void {
    const plan = this.plan();
    if (plan.excedeLimite || !plan.total) return;
    this.impresion.imprimirEtiquetas(plan.paginas, this.formato());
  }

  private desdeCompra(): LineaEtiquetaProducto[] {
    const compra: unknown = this.router.currentNavigation()?.extras.state?.['etiquetasCompra'];
    return Array.isArray(compra) ? compra : [];
  }

  private async cargar(operacion: () => Promise<void>): Promise<void> {
    this.cargando.set(true);
    try {
      await operacion();
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudieron preparar las etiquetas.'));
    } finally {
      this.cargando.set(false);
    }
  }
}
