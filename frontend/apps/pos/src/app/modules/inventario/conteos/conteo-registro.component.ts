import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import type { ConteoInventarioResource, CrearConteoRequest, RevisionConteoResource } from '@nianva/api-contrato';
import { generarLlaveIdempotencia } from '@nianva/core-http';
import { ConteoInventarioService, LoteInventarioListadoService, ProductoService } from '@nianva/domain-inventario';
import { SesionActualService } from '@nianva/domain-sesion';
import { estadoVisual } from '@nianva/ui-feedback';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { CantidadPipe, DineroPipe } from '@nianva/ui-format';
import { DatosComponent, PageComponent, PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { EntidadSelectorComponent, RecordTabsComponent, ToastService, mensajeError } from '@nianva/ui-shared';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import {
  BUSCADOR_CATEGORIA, BUSCADOR_DEPARTAMENTO, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO,
  type VarianteDeProductoBuscable,
} from '../../../core/buscadores-entidad.tokens';
import { lineaCapturada, varianteEscaneada } from './captura-conteo';

type Accion = 'aplicar' | 'cancelar' | 'no-contados-a-cero';
type Lote = { id: string; codigo: string | null; fecha_caducidad: string | null };

@Component({
  selector: 'nucleo-conteo-registro',
  imports: [
    FormsModule, PageComponent, PageHeaderComponent, SectionComponent, CampoComponent, BtnEnviarComponent,
    EntidadSelectorComponent, RecordTabsComponent, CantidadPipe, DineroPipe, DatosComponent,
  ],
  templateUrl: './conteo-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConteoRegistroComponent {
  private readonly servicio = inject(ConteoInventarioService);
  private readonly lotes = inject(LoteInventarioListadoService);
  private readonly productos = inject(ProductoService);
  private readonly variantesProducto = inject(BUSCADOR_VARIANTE_DE_PRODUCTO);
  private readonly sesion = inject(SesionActualService);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly buscadorCategoria = inject(BUSCADOR_CATEGORIA);
  protected readonly buscadorDepartamento = inject(BUSCADOR_DEPARTAMENTO);
  protected readonly selectorProducto = viewChild(EntidadSelectorComponent);
  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly conteo = signal<ConteoInventarioResource | null>(null);
  protected readonly estadoVisible = computed(() => estadoVisual('conteoInventario', this.conteo()?.estado ?? 'borrador')?.etiqueta ?? 'Borrador');
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('listo');
  protected readonly enviando = signal(false);
  protected readonly resolviendo = signal(false);
  protected readonly alcance = signal<CrearConteoRequest['alcance']>('total');
  protected readonly ciego = signal(true);
  protected readonly seleccion = signal<number | null>(null);
  protected readonly productosElegidos = signal<{ id: number; nombre: string }[]>([]);
  protected readonly codigo = signal('');
  protected readonly variantes = signal<VarianteDeProductoBuscable[]>([]);
  protected readonly variante = signal<number | null>(null);
  protected readonly manejaLotes = signal(false);
  protected readonly lotesDisponibles = signal<Lote[]>([]);
  protected readonly lote = signal('');
  protected readonly codigoLote = signal('');
  protected readonly caducidad = signal('');
  protected readonly cantidad = signal('1');
  protected readonly modo = signal<'sumar' | 'reemplazar'>('sumar');
  protected readonly confirmacion = signal<Accion | null>(null);
  protected readonly revision = signal<RevisionConteoResource | null>(null);
  protected readonly preparando = signal(false);
  protected readonly tabs = [{ label: 'Líneas capturadas' }];
  protected readonly puedeContar = computed(() => this.sesion.visible('inventario.contar') && !this.sesion.soloLectura());
  protected readonly puedeAplicar = computed(() => this.sesion.visible('inventario.aplicar_conteo') && !this.sesion.soloLectura());
  protected readonly datosCaptura = computed(() => {
    const variante = this.variante();
    return variante === null ? null : lineaCapturada(variante, this.cantidad(), this.manejaLotes(), {
      id: this.lote(), codigo: this.codigoLote(), caducidad: this.caducidad(),
    });
  });
  private seleccionVigente = 0;
  private solicitudLotes = 0;
  private reintento: { accion: Accion; llave: string } | null = null;

  constructor() {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    if (this.id === null) return;
    this.estado.set('cargando');
    try {
      this.conteo.set(await firstValueFrom(this.servicio.obtener(this.id)));
      this.estado.set('listo');
    } catch {
      this.estado.set('error');
    }
  }

  protected async incluirProducto(id: number | null): Promise<void> {
    if (id === null || this.productosElegidos().some((producto) => producto.id === id)) return;
    try {
      const producto = await firstValueFrom(this.buscadorProducto.obtener(id));
      this.productosElegidos.update((lista) => lista.some((item) => item.id === id) ? lista : [...lista, producto]);
      this.selectorProducto()?.limpiar();
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudo abrir el producto.'));
    }
  }

  protected quitarProducto(id: number): void {
    this.productosElegidos.update((lista) => lista.filter((producto) => producto.id !== id));
  }

  protected async crear(): Promise<void> {
    if (!this.puedeContar() || this.enviando()) return;
    const alcance = this.alcance();
    const seleccion = this.seleccion();
    const cuerpo: CrearConteoRequest = { alcance, ciego: this.ciego() };
    if (alcance === 'productos') {
      cuerpo.producto_ids = this.productosElegidos().map(({ id }) => id);
      if (!cuerpo.producto_ids.length) return;
    }
    if (alcance === 'categoria' || alcance === 'departamento') {
      if (seleccion === null) return;
      if (alcance === 'categoria') cuerpo.categoria_id = seleccion;
      else cuerpo.departamento_id = seleccion;
    }
    await this.enviar(async () => {
      const creado = await firstValueFrom(this.servicio.crear(cuerpo));
      await this.router.navigate(['../', creado.id], { relativeTo: this.ruta });
    });
  }

  protected async elegirProducto(id: number | null): Promise<void> {
    const solicitud = ++this.seleccionVigente;
    this.variantes.set([]);
    this.manejaLotes.set(false);
    await this.elegirVariante(null);
    if (solicitud !== this.seleccionVigente) return;
    if (id === null) {
      this.resolviendo.set(false);
      return;
    }
    this.resolviendo.set(true);
    try {
      const { producto, variantes } = await firstValueFrom(forkJoin({
        producto: this.productos.obtener(id),
        variantes: this.variantesProducto.hijosDe(id),
      }));
      if (solicitud !== this.seleccionVigente) return;
      this.manejaLotes.set(producto.producto.maneja_lotes === true);
      this.variantes.set(variantes);
      await this.elegirVariante(variantes.length === 1 ? variantes[0].id : null);
    } catch (error) {
      if (solicitud === this.seleccionVigente) this.toast.error(mensajeError(error, 'No se pudo cargar el producto.'));
    } finally {
      if (solicitud === this.seleccionVigente) this.resolviendo.set(false);
    }
  }

  protected async escanear(): Promise<void> {
    const codigo = this.codigo().trim();
    if (!codigo || this.resolviendo()) return;
    const solicitud = ++this.seleccionVigente;
    this.resolviendo.set(true);
    this.cantidad.set('1');
    await this.elegirVariante(null);
    try {
      const pagina = await firstValueFrom(this.productos.listar({ first: 0, rows: 100, sortField: '', sortOrder: 1, filters: {} }, codigo));
      const candidatos = await firstValueFrom(pagina.data.length ? forkJoin(
        pagina.data.map((producto) => this.variantesProducto.hijosDe(producto.id)),
      ) : of([]));
      if (solicitud !== this.seleccionVigente) return;
      const indice = candidatos.findIndex((lista) => varianteEscaneada(codigo, lista) !== null);
      if (indice === -1) {
        this.toast.error('No se encontró una variante con ese código.');
        return;
      }
      this.manejaLotes.set(pagina.data[indice].maneja_lotes === true);
      this.variantes.set(candidatos[indice]);
      await this.elegirVariante(varianteEscaneada(codigo, candidatos[indice])?.id ?? null);
      if (solicitud === this.seleccionVigente) this.codigo.set('');
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudo buscar el código.'));
    } finally {
      if (solicitud === this.seleccionVigente) this.resolviendo.set(false);
    }
  }

  protected async elegirVariante(id: number | null): Promise<void> {
    const solicitud = ++this.solicitudLotes;
    this.variante.set(id);
    this.lotesDisponibles.set([]);
    this.lote.set('');
    this.codigoLote.set('');
    this.caducidad.set('');
    if (id === null || !this.manejaLotes()) return;
    const sucursal = this.conteo()?.sucursal_id;
    try {
      const lotes = await firstValueFrom(this.lotes.listar({
        page: 1, rows: 100, sortField: 'fecha_caducidad', sortOrder: 'asc',
        filtros: { filtro_variante_id: String(id), filtro_incluir_agotados: '1', filtro_sucursal_id: sucursal?.toString() },
      }));
      if (solicitud === this.solicitudLotes) this.lotesDisponibles.set(lotes.data);
    } catch (error) {
      if (solicitud === this.solicitudLotes) this.toast.error(mensajeError(error, 'No se pudieron cargar los lotes.'));
    }
  }

  protected async capturar(): Promise<void> {
    const linea = this.datosCaptura();
    if (this.id === null || linea === null || this.conteo()?.estado !== 'borrador' || !this.puedeContar() || this.resolviendo()) return;
    const id = this.id;
    const seleccion = this.solicitudLotes;
    const cantidad = this.cantidad();
    await this.enviar(async () => {
      this.conteo.set(await firstValueFrom(this.servicio.capturar(id, { modo: this.modo(), lineas: [linea] })));
      if (seleccion === this.solicitudLotes && cantidad === this.cantidad()) this.cantidad.set('1');
    });
  }

  protected async preparar(accion: Accion): Promise<void> {
    if (this.id === null || this.preparando() || this.enviando()) return;
    this.revision.set(null);
    this.confirmacion.set(null);
    if (accion === 'cancelar') {
      this.confirmacion.set(accion);
      return;
    }

    this.preparando.set(true);
    try {
      this.revision.set(await firstValueFrom(this.servicio.revision(this.id)));
      this.confirmacion.set(accion);
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudo cargar la revisión del conteo.'));
    } finally {
      this.preparando.set(false);
    }
  }

  protected async ejecutar(): Promise<void> {
    const accion = this.confirmacion();
    const id = this.id;
    if (!accion || !id || this.conteo()?.estado !== 'borrador') return;
    if (accion === 'no-contados-a-cero' ? !this.puedeContar() : !this.puedeAplicar()) return;
    const llave = this.reintento?.accion === accion ? this.reintento.llave : generarLlaveIdempotencia();
    this.reintento = { accion, llave };
    await this.enviar(async () => {
      this.conteo.set(await firstValueFrom(this.servicio.ejecutar(id, accion, llave)));
      this.confirmacion.set(null);
      this.reintento = null;
    });
  }

  private async enviar(operacion: () => Promise<void>): Promise<void> {
    if (this.enviando()) return;
    this.enviando.set(true);
    try {
      await operacion();
    } catch (error) {
      this.toast.error(mensajeError(error, 'No se pudo guardar el conteo.'));
    } finally {
      this.enviando.set(false);
    }
  }
}
