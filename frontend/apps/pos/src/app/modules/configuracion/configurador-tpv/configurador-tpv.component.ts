import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormField } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatButton, MatIconButton } from '@angular/material/button';
import { limitesDe } from '@nianva/api-contrato';
import { ConfiguracionTpvService, type CambiosTpv, type ConfiguracionTpv } from '@nianva/domain-configuracion';
import { AtributoService } from '@nianva/domain-inventario';
import { TerminalListadoService } from '@nianva/domain-nucleo';
import { SesionActualService } from '@nianva/domain-sesion';
import { MetodoPagoService } from '@nianva/domain-tpv';
import { BadgeComponent, ToastService } from '@nianva/ui-feedback';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { DatosComponent, PageComponent, SectionComponent } from '@nianva/ui-layout';
import { RegistroComponent } from '@nianva/ui-registro';
import { esErrorNegocio, mensajeError } from '@nianva/ui-shared';
import { EMPTY, Observable, expand, finalize, reduce, switchMap } from 'rxjs';

type Herramienta = ConfiguracionTpv['herramientas'][number];
type Campo = keyof CambiosTpv;
type Opcion<T> = { id: T; nombre: string };
type CampoEscalar = Exclude<Campo, 'atributos_visibles' | 'herramientas' | 'metodo_pago_predeterminado_id' | 'minutos_bloqueo'>;
type Definicion = { clave: CampoEscalar; etiqueta: string; opciones?: Readonly<Record<string, string>> };

const PERFILES = { retail: 'Retail', tecnico: 'Técnico', rapida: 'Rápida', medida: 'Medida', general: 'General' } satisfies Record<ConfiguracionTpv['perfil_operativo'], string>;
const VISTAS = { cuadricula: 'Cuadrícula', lista: 'Lista', express: 'Express' } satisfies Record<ConfiguracionTpv['vista_catalogo'], string>;
const DENSIDADES = { comoda: 'Cómoda', compacta: 'Compacta' } satisfies Record<ConfiguracionTpv['densidad'], string>;
const FORMATOS = { '58mm': '58 mm', '80mm': '80 mm', carta: 'Carta' } satisfies Record<ConfiguracionTpv['formato_impresion'], string>;
const HERRAMIENTAS = {
  consulta_precio: 'Consultar precio', descuentos: 'Descuentos', devoluciones: 'Devoluciones',
  historial: 'Historial', caja: 'Caja', bloqueo: 'Bloqueo',
} satisfies Record<Herramienta, string>;
const ORIGENES = { giro: 'Giro', negocio: 'Negocio', terminal: 'Terminal' } as const;

@Component({
  selector: 'nucleo-configurador-tpv',
  imports: [BadgeComponent, BtnEnviarComponent, CampoComponent, DatosComponent, FormsModule, MatButton,
    MatFormField, MatIconButton, MatInput, MatOption, MatSelect, NgTemplateOutlet, PageComponent, RegistroComponent, SectionComponent],
  templateUrl: './configurador-tpv.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguradorTpvComponent implements OnInit {
  readonly terminal = input<number | null>(null);
  private readonly servicio = inject(ConfiguracionTpvService);
  private readonly sesion = inject(SesionActualService);
  private readonly atributosApi = inject(AtributoService);
  private readonly metodosApi = inject(MetodoPagoService);
  private readonly terminalesApi = inject(TerminalListadoService);
  private readonly toast = inject(ToastService);
  private readonly destruir = inject(DestroyRef);

  protected readonly puedeVer = computed(() => this.tiene(this.terminal() === null ? 'configuracion.ver' : 'terminales.administrar'));
  protected readonly puedeEditar = computed(() => this.puedeVer() && this.tiene(this.terminal() === null ? 'configuracion.editar' : 'terminales.administrar'));
  protected readonly puedeVerAtributos = computed(() => this.tiene('inventario.ver') && this.sesion.concedida('catalogo'));
  protected readonly puedeVerMetodos = computed(() => this.tiene('metodos_pago.ver'));
  protected readonly atributos = signal<Opcion<number>[] | null>(null);
  protected readonly metodos = signal<Opcion<number>[] | null>(null);
  protected readonly terminales = signal<Opcion<number>[]>([]);
  protected readonly origenCopia = signal<number | null>(null);
  protected readonly confirmar = signal<'copiar' | 'restaurar' | null>(null);
  protected readonly actual = signal<ConfiguracionTpv | null>(null);
  protected readonly cambios = signal<CambiosTpv>({});
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly editando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly guardado = signal(false);
  protected readonly vistaPrevia = signal(false);
  protected readonly errorCatalogos = signal('');
  protected readonly ancho = limitesDe('/configuracion/tpv', 'put').ancho_carrito;
  protected readonly herramientas = HERRAMIENTAS;
  protected readonly opcionesHerramientas = Object.entries(HERRAMIENTAS)
    .map(([id, nombre]) => ({ id: id as Herramienta, nombre }));

  protected readonly secciones: readonly { titulo: string; campos: readonly Definicion[] }[] = [
    { titulo: 'Perfil', campos: [{ clave: 'perfil_operativo', etiqueta: 'Perfil operativo', opciones: PERFILES }] },
    { titulo: 'Catálogo', campos: [
      { clave: 'vista_catalogo', etiqueta: 'Vista del catálogo', opciones: VISTAS },
      { clave: 'mostrar_imagenes', etiqueta: 'Mostrar imágenes' },
      { clave: 'mostrar_sku', etiqueta: 'Mostrar SKU' },
      { clave: 'mostrar_existencias', etiqueta: 'Mostrar existencias' },
    ] },
    { titulo: 'Carrito', campos: [{ clave: 'ancho_carrito', etiqueta: 'Ancho del carrito (%)' }] },
    { titulo: 'Impresión', campos: [
      { clave: 'formato_impresion', etiqueta: 'Formato de impresión', opciones: FORMATOS },
      { clave: 'impresion_automatica', etiqueta: 'Impresión automática' },
    ] },
    { titulo: 'Apariencia y accesibilidad', campos: [
      { clave: 'densidad', etiqueta: 'Densidad', opciones: DENSIDADES },
      { clave: 'modo_tactil', etiqueta: 'Modo táctil' },
    ] },
    { titulo: 'Comportamiento', campos: [
      { clave: 'mostrar_confirmacion', etiqueta: 'Mostrar confirmación' },
      { clave: 'sonidos_activos', etiqueta: 'Activar sonidos' },
    ] },
  ];

  protected readonly numero = Number;
  protected readonly metodoActual = computed(() => {
    const id = this.valor('metodo_pago_predeterminado_id');
    return id == null ? 'Sin método predeterminado' : this.nombreMetodo(id);
  });
  protected readonly etiquetaVista = computed(() => VISTAS[this.valor('vista_catalogo') ?? 'lista']);
  protected readonly etiquetaDensidad = computed(() => DENSIDADES[this.valor('densidad') ?? 'comoda']);
  protected readonly herramientasPrevias = computed(() => {
    const lista = this.valor('herramientas');
    return lista === null ? 'Heredadas al guardar' : lista?.map((id) => HERRAMIENTAS[id]).join(', ') || 'Ninguna';
  });

  protected claveHerramienta(valor: string): Herramienta {
    return valor as Herramienta;
  }

  protected readonly anchoValido = computed(() => {
    const valor = this.cambios().ancho_carrito;
    return valor == null || (Number.isInteger(valor) && valor >= this.ancho.minimum && valor <= this.ancho.maximum);
  });

  protected readonly minutosBloqueo = computed(() => this.valor('minutos_bloqueo') ?? 0);
  protected readonly bloqueoValido = computed(() => {
    const minutos = this.minutosBloqueo();
    return Number.isInteger(minutos) && minutos >= 0 && minutos <= 60;
  });

  ngOnInit(): void {
    this.cargar();
    if (!this.puedeVer()) return;
    if (this.puedeVerAtributos()) {
      this.atributosApi.conValores().pipe(takeUntilDestroyed(this.destruir)).subscribe({
        next: (atributos) => this.atributos.set(atributos),
        error: (error: unknown) => this.errorCatalogo(error, 'No se pudieron cargar los atributos.'),
      });
    }
    if (this.puedeVerMetodos()) {
      this.metodosApi.listar().pipe(takeUntilDestroyed(this.destruir)).subscribe({
        next: (metodos) => this.metodos.set(metodos),
        error: (error: unknown) => this.errorCatalogo(error, 'No se pudieron cargar los métodos de pago.'),
      });
    }
    const terminal = this.terminal();
    if (terminal !== null) {
      this.terminalesApi.listar({ page: 1, rows: 100, filtro_activo: '' }).pipe(
        expand(({ meta }) => meta.page * meta.rows < meta.total
          ? this.terminalesApi.listar({ page: meta.page + 1, rows: 100, filtro_activo: '' }) : EMPTY),
        reduce((terminales, { data }) => terminales.concat(data.filter(({ id }) => id !== terminal)), [] as Opcion<number>[]),
        takeUntilDestroyed(this.destruir),
      ).subscribe({
        next: (terminales) => this.terminales.set(terminales),
        error: (error: unknown) => this.errorCatalogo(error, 'No se pudieron cargar las terminales.'),
      });
    }
  }

  protected cargar(): void {
    if (!this.puedeVer()) return;
    this.estado.set('cargando');
    this.servicio.obtener(this.terminal()).pipe(takeUntilDestroyed(this.destruir)).subscribe({
      next: (actual) => {
        this.actual.set(actual);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected editar(): void {
    if (this.puedeEditar()) this.editando.set(true);
  }

  protected cancelar(): void {
    this.cambios.set({});
    this.editando.set(false);
    this.vistaPrevia.set(false);
    this.confirmar.set(null);
    this.origenCopia.set(null);
  }

  protected valor<K extends Campo>(campo: K): CambiosTpv[K] | ConfiguracionTpv[K] {
    const cambios = this.cambios();
    return Object.hasOwn(cambios, campo) ? cambios[campo] : this.actual()?.[campo];
  }

  protected origen(campo: Campo): string {
    const cambio = this.cambios()[campo];
    if (Object.hasOwn(this.cambios(), campo)) {
      if (cambio === null && this.terminal() !== null) return 'Heredado al guardar';
      return this.terminal() === null ? 'Negocio' : 'Terminal';
    }
    const origen = this.actual()?.origen[campo];
    return origen === undefined ? 'Sin definir' : ORIGENES[origen];
  }

  protected texto(campo: Definicion): string {
    const valor = this.valor(campo.clave);
    if (valor == null) return 'Heredar';
    if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
    return campo.opciones?.[valor] ?? String(valor);
  }

  protected opciones(campo: Definicion): [string, string][] {
    return Object.entries(campo.opciones ?? {});
  }

  protected cambiar<K extends Campo>(campo: K, valor: CambiosTpv[K]): void {
    if (!this.editando() || !this.puedeEditar() || this.enviando()) return;
    if (campo === 'atributos_visibles' && (!this.puedeVerAtributos() || this.atributos() === null)) return;
    if (campo === 'metodo_pago_predeterminado_id' && (!this.puedeVerMetodos() || this.metodos() === null)) return;
    this.cambios.update((cambios) => ({ ...cambios, [campo]: valor }));
  }

  protected heredar(campo: Campo): void {
    if (this.terminal() !== null) this.cambiar(campo, null);
  }

  // UI19-H5-10: heredar solo tiene sentido si la terminal tiene (o va a guardar) un valor propio.
  protected puedeHeredar(campo: Campo): boolean {
    if (this.terminal() === null) return false;
    const cambios = this.cambios();
    if (Object.hasOwn(cambios, campo)) return cambios[campo] !== null;
    const origen = this.actual()?.origen[campo];
    return origen === undefined || origen === 'terminal';
  }

  protected nombreAtributo(id: number): string {
    return this.atributos()?.find((atributo) => atributo.id === id)?.nombre ?? 'Atributo ' + id;
  }

  protected nombreMetodo(id: number): string {
    return this.metodos()?.find((metodo) => metodo.id === id)?.nombre ?? 'Método de pago ' + id;
  }

  protected editarLista<T extends Herramienta | number>(lista: readonly T[], elemento: T, accion: 'agregar' | 'quitar' | 'subir' | 'bajar'): T[] {
    const copia = [...lista];
    const indice = copia.indexOf(elemento);
    if (accion === 'agregar' && indice === -1) return [...copia, elemento];
    if (accion === 'quitar') return copia.filter((id) => id !== elemento);
    const destino = indice + (accion === 'subir' ? -1 : 1);
    if (indice < 0 || destino < 0 || destino >= copia.length) return copia;
    copia.splice(indice, 1);
    copia.splice(destino, 0, elemento);
    return copia;
  }

  protected guardar(): void {
    if (!this.anchoValido() || !this.bloqueoValido()) return;
    const cambios = { ...this.cambios() };
    if (!this.puedeVerAtributos()) delete cambios.atributos_visibles;
    if (!this.puedeVerMetodos()) delete cambios.metodo_pago_predeterminado_id;
    if (Object.keys(cambios).length === 0) return;
    this.ejecutar(() => this.servicio.guardar(this.terminal(), cambios));
  }

  protected confirmarOperacion(): void {
    const terminal = this.terminal();
    if (terminal === null) return;
    const origen = this.origenCopia();
    if (this.confirmar() === 'copiar' && origen !== null && this.terminales().some(({ id }) => id === origen)) {
      this.ejecutar(() => this.servicio.copiar(terminal, origen));
    }
    if (this.confirmar() === 'restaurar') {
      this.ejecutar(() => this.servicio.restaurar(terminal).pipe(switchMap(() => this.servicio.obtener(terminal))));
    }
  }

  private ejecutar(accion: () => Observable<ConfiguracionTpv>): void {
    if (!this.editando() || !this.puedeEditar() || this.enviando()) return;
    this.enviando.set(true);
    accion().pipe(takeUntilDestroyed(this.destruir), finalize(() => this.enviando.set(false))).subscribe({
      next: (actual) => {
        this.actual.set(actual);
        this.guardado.set(true);
        this.cancelar();
        this.toast.success('Configuración del TPV guardada.');
      },
      error: (error: unknown) => this.toast.error(esErrorNegocio(error, 'sin_permiso')
        ? 'Ya no tienes permiso para guardar esta configuración.'
        : mensajeError(error, 'No se pudo guardar la configuración del TPV.')),
    });
  }

  private tiene(permiso: string): boolean {
    return this.sesion.sesion()?.permisos.includes(permiso) ?? false;
  }

  private errorCatalogo(error: unknown, fallback: string): void {
    this.errorCatalogos.update((mensaje) => [mensaje, mensajeError(error, fallback)].filter(Boolean).join(' '));
  }
}
