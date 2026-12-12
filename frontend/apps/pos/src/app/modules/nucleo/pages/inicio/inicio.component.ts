import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { EmptyComponent, TablaComponent, type ColumnaListado } from '@nianva/ui-data';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { AlertComponent, KpiComponent, SkeletonComponent, type ComparacionKpi } from '@nianva/ui-feedback';
import { CantidadPipe, DineroPipe, FORMATO_REGIONAL, FechaPipe } from '@nianva/ui-format';
import { DatosComponent, PageComponent, PageHeaderComponent, SectionComponent, TarjetaComponent, TarjetasComponent } from '@nianva/ui-layout';

import { CajaActual, CajaService } from '@nianva/domain-tpv';
import { SesionActualService } from '@nianva/domain-sesion';
import {
  InicioResumenMetricas, InicioService, type ComparacionesInicio, type PeriodoSerieInicio, type SerieInicio,
  type VarianteRankingInicio,
} from '@nianva/domain-nucleo';
import { GraficaSerieComponent } from '@nianva/ui-report';
import { mensajeError } from '@nianva/ui-shared';

import { RentabilidadComponent } from '../../../../core/rentabilidad/rentabilidad.component';

/**
 * Reemplaza el placeholder de "Núcleo" (ver el reporte de Fase C, punto
 * 4). Junta datos de Tpv (caja) e Inicio (ventas del dia + apartados por
 * vencer, InicioController -- cruce Tpv+Apartados documentado ahi) en
 * una sola pantalla -- inyecta CajaService de Tpv directamente (excepcion
 * de dependencia entre modulos ya establecida en el frontend, ver
 * ProductoDetalleComponent->ConfiguracionService).
 */
/**
 * Portada de Nucleo: junta caja y el resumen de ventas del dia. Inyecta
 * CajaService de Tpv directamente, una excepcion de dependencia ya
 * establecida en el frontend.
 */
@Component({
  selector: 'nucleo-inicio',
  standalone: true,
  imports: [
    CantidadPipe, DatosComponent, DineroPipe, EmptyComponent, FechaPipe, GraficaSerieComponent,
    AlertComponent, KpiComponent, MatButton, MatIconButton, MatMenu, MatMenuItem, MatMenuTrigger, NgTemplateOutlet,
    PageComponent, PageHeaderComponent, RentabilidadComponent, RouterLink, SectionComponent,
    SkeletonComponent, TablaComponent, TarjetaComponent, TarjetasComponent,
  ],
  templateUrl: './inicio.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InicioComponent implements OnInit, OnDestroy {
  private readonly inicioService = inject(InicioService);
  private readonly cajaService = inject(CajaService);
  private readonly sesionActual = inject(SesionActualService);
  private readonly formato = inject(FORMATO_REGIONAL);

  protected readonly cargandoResumen = signal(true);
  protected readonly resumen = signal<InicioResumenMetricas | null>(null);
  protected readonly errorResumen = signal<string | null>(null);
  protected readonly estadoResumen = computed(() => this.cargandoResumen() ? 'cargando' : this.errorResumen() ? 'error' : 'listo');
  protected readonly serie = computed(() => this.resumen()?.ventas_ultimos_siete_dias?.map(
    ({ fecha, vendido }) => ({ fecha, importe: vendido }),
  ) ?? []);
  // UI-22 (UI19-I5): comparaciones, minigráfica y gráfica por periodo con lo que publica el servidor.
  protected readonly comparaciones = computed(() => {
    const datos = this.resumen()?.comparaciones;
    return {
      ventas: this.comparacionDelDia(datos?.ventas_hoy, true),
      tickets: this.comparacionDelDia(datos?.tickets_hoy, true),
      gastos: this.comparacionDelDia(datos?.gastos_hoy, false),
      ingresos: this.comparacionDelMes(datos?.ventas_netas_comerciales_mes),
    };
  });
  protected readonly serieMinigrafica = computed(() => {
    const dias = this.resumen()?.ventas_ultimos_siete_dias ?? [];
    return dias.length === 0 ? null : dias.map(({ vendido }) => Number(vendido));
  });
  protected readonly periodos: readonly { valor: PeriodoSerieInicio; etiqueta: string }[] = [
    { valor: '7d', etiqueta: '7 días' },
    { valor: '30d', etiqueta: '30 días' },
    { valor: '12m', etiqueta: '12 meses' },
  ];
  protected readonly periodo = signal<PeriodoSerieInicio>('7d');
  private readonly serieRemota = signal<SerieInicio | null>(null);
  protected readonly cargandoSerie = signal(false);
  protected readonly errorSerie = signal<string | null>(null);
  protected readonly tituloGrafica = computed(() => {
    const titulos: Record<PeriodoSerieInicio, string> = {
      '7d': 'Ventas de los últimos 7 días', '30d': 'Ventas de los últimos 30 días', '12m': 'Ventas de los últimos 12 meses',
    };
    return titulos[this.periodo()];
  });
  protected readonly agrupacionGrafica = computed(() => this.periodo() === '12m' ? 'mes' : 'dia');
  protected readonly puntosGrafica = computed(() => {
    const remota = this.serieRemota();
    return this.periodo() === '7d' || remota === null
      ? this.serie()
      : remota.puntos.map(({ fecha, vendido }) => ({ fecha, importe: vendido }));
  });
  protected readonly puedeVender = computed(() =>
    this.sesionActual.sesion() !== null && this.sesionActual.visible('ventas.crear', undefined, 'tpv'));
  protected readonly fechaHoy = computed(() => new Intl.DateTimeFormat(this.formato.locale, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date()));
  protected readonly puedeVerLotes = computed(() => this.sesionActual.sesion() !== null
    && this.sesionActual.visible('inventario.ver', undefined, 'inventario'));
  protected readonly puedeVerReporteVentas = computed(() =>
    this.sesionActual.sesion() !== null && this.sesionActual.visible('reportes.ver', undefined, 'reportes'));
  // C4: el servidor solo manda el conteo con multisucursal y el permiso de recibir; la tarjeta
  // lleva al listado filtrado por los traspasos en tránsito hacia la sucursal del usuario.
  protected readonly traspasosPorRecibir = computed(() => this.resumen()?.traspasos_por_recibir ?? null);
  protected readonly filtroTraspasos = computed(() => {
    const sucursal = this.sesionActual.sesion()?.sucursal?.id;

    return sucursal === undefined
      ? { filtro_estado: 'en_transito' }
      : { filtro_estado: 'en_transito', filtro_sucursal_destino_id: sucursal };
  });
  protected columnasRanking(grupo: { variantes: readonly VarianteRankingInicio[] }): ColumnaListado<VarianteRankingInicio>[] {
    return [
      { tipo: 'principal', campo: 'producto_nombre', encabezado: 'Producto' },
      ...(grupo.variantes.some((fila) => fila.variante_nombre !== null && fila.variante_nombre !== undefined)
        ? [{ tipo: 'texto' as const, campo: 'variante_nombre' as const, encabezado: 'Variante' }]
        : []),
      { tipo: 'cantidad', campo: 'cantidad_base', encabezado: 'Cantidad base' },
    ];
  }

  protected filasRanking(grupo: { variantes: readonly VarianteRankingInicio[] }): VarianteRankingInicio[] {
    return grupo.variantes.map((fila) => ({ ...fila, variante_nombre: fila.variante_nombre ?? '—' }));
  }

  protected readonly cargandoCaja = signal(true);
  protected readonly caja = signal<CajaActual | null>(null);
  protected readonly terminalCaja = computed(() => this.sesionActual.sesion()?.terminal?.nombre ?? 'Sin terminal');
  private readonly ahora = signal(Date.now());
  private temporizador: ReturnType<typeof setInterval> | null = null;
  protected readonly duracionCaja = computed(() => {
    const apertura = this.caja()?.sesion?.fecha_apertura;
    if (apertura === undefined) return null;
    const inicio = Date.parse(apertura);
    if (Number.isNaN(inicio)) return null;
    return Math.max(0, this.ahora() - inicio);
  });
  protected readonly duracionTexto = computed(() => {
    const ms = this.duracionCaja();
    if (ms === null) return 'Duración no disponible';
    const minutos = Math.floor(ms / 60000);
    const horas = Math.floor(minutos / 60);
    const dias = Math.floor(horas / 24);
    if (dias >= 2) return 'más de 2 días';
    return horas >= 1 ? `${horas} h ${minutos % 60} min` : `${minutos} min`;
  });
  protected readonly avisoCaja = computed(() => {
    const ms = this.duracionCaja();
    if (ms === null) return null;
    if (ms >= 48 * 3600000) return 'Esta caja lleva más de 2 días abierta.';
    if (ms >= 24 * 3600000) return 'Esta caja lleva más de 24 horas abierta.';
    return null;
  });

  ngOnInit(): void {
    this.cargarResumen();
    this.temporizador = setInterval(() => this.ahora.set(Date.now()), 60000);

    this.cajaService.actual().subscribe({
      next: (caja) => {
        this.caja.set(caja);
        this.cargandoCaja.set(false);
      },
      error: () => this.cargandoCaja.set(false),
    });
  }

  protected cargarResumen(): void {
    this.cargandoResumen.set(true);
    this.errorResumen.set(null);
    this.inicioService.resumen().subscribe({
      next: (resumen) => {
        this.resumen.set(resumen);
        this.cargandoResumen.set(false);
      },
      error: (error: unknown) => {
        this.errorResumen.set(mensajeError(error, 'No se pudo cargar el resumen.'));
        this.cargandoResumen.set(false);
      },
    });
  }

  @HostListener('window:focus')
  protected alRecuperarFoco(): void {
    this.ahora.set(Date.now());
  }

  ngOnDestroy(): void {
    if (this.temporizador !== null) clearInterval(this.temporizador);
  }

  /** 7 días sale del resumen; 30 días y 12 meses se piden al servidor. Si falla, vuelve al periodo mostrado. */
  protected cambiarPeriodo(periodo: PeriodoSerieInicio): void {
    if (periodo === this.periodo() || this.cargandoSerie()) return;
    const anterior = this.periodo();
    this.errorSerie.set(null);
    this.periodo.set(periodo);
    if (periodo === '7d') {
      this.serieRemota.set(null);
      return;
    }
    this.cargandoSerie.set(true);
    this.inicioService.serie(periodo).subscribe({
      next: (serie) => {
        this.serieRemota.set(serie);
        this.cargandoSerie.set(false);
      },
      error: (error: unknown) => {
        this.periodo.set(anterior);
        this.errorSerie.set(mensajeError(error, 'No se pudo cargar la serie de ventas.'));
        this.cargandoSerie.set(false);
      },
    });
  }

  private comparacionDelDia(
    datos: ComparacionesInicio['ventas_hoy'] | ComparacionesInicio['tickets_hoy'] | undefined,
    subirEsBueno: boolean,
  ): ComparacionKpi | null {
    if (datos === undefined) return null;
    const dia = new Intl.DateTimeFormat(this.formato.locale, { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
      .format(this.fechaUtc(datos.hasta)).replace('.', '');
    return { variacion: this.variacion(datos.variacion_porcentaje), etiqueta: 'vs. ' + dia, subirEsBueno };
  }

  private comparacionDelMes(datos: ComparacionesInicio['ventas_netas_comerciales_mes'] | undefined): ComparacionKpi | null {
    if (datos === undefined) return null;
    const mes = new Intl.DateTimeFormat(this.formato.locale, { month: 'short', timeZone: 'UTC' })
      .format(this.fechaUtc(datos.hasta)).replace('.', '');
    const desde = Number(datos.desde.slice(8, 10));
    const hasta = Number(datos.hasta.slice(8, 10));
    const dias = desde === hasta ? String(desde) : desde + '–' + hasta;
    return { variacion: this.variacion(datos.variacion_porcentaje), etiqueta: 'vs. ' + dias + ' ' + mes, subirEsBueno: true };
  }

  private variacion(valor: string | null): number | null {
    return valor === null ? null : Number(valor);
  }

  private fechaUtc(fecha: string): Date {
    const [anio, mes, dia] = fecha.split('-').map(Number);
    return new Date(Date.UTC(anio, mes - 1, dia));
  }
}
