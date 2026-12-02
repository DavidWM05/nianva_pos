import { PaletaTenantService } from '../../../../core/paleta-tenant.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { RecordTabConfig, RecordTabsComponent, ToastService, mensajeError } from '@nianva/ui-shared';
import { DatosComponent, EstadoPagina, PageComponent, PageHeaderComponent, REGISTRO_NAVEGACION, SectionComponent } from '@nianva/ui-layout';
import { AlertComponent, BadgeComponent, SkeletonComponent, estadoVisual } from '@nianva/ui-feedback';
import { FechaHoraPipe, FechaPipe } from '@nianva/ui-format';
import { SesionActualService } from '@nianva/domain-sesion';
import { AuthStateService } from '../../../../auth/auth-state.service';

import { FormsModule } from '@angular/forms';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { ConfiguracionFormComponent } from '../../configuracion-form/configuracion-form.component';
import { ConfiguracionSeguridadFormComponent } from '../../configuracion-seguridad-form/configuracion-seguridad-form.component';
import { ConfiguracionSeguridad, ConfiguracionService, ConfiguracionTenant, ConfiguracionTenantFormPayload, LicenciaLocal } from '@nianva/domain-configuracion';
import { PerfilGiroComponent } from '../../perfil-giro/perfil-giro.component';

/**
 * "Empresa" (moneda/ticket/logo/backup + dias de dispositivo confiable) y
 * "Licencia" (estado real via LicenciaLocalController, ver el reporte del
 * cliente de licenciamiento) como tabs de una sola pantalla
 * (RecordTabsComponent), en vez de dos rutas separadas -- ver el reporte
 * de reorganizacion del sidebar. Dentro de Empresa, las dos secciones
 * (datos del tenant / dias de dispositivo confiable) se muestran/ocultan
 * de forma INDEPENDIENTE segun la respuesta del backend a cada GET --
 * gateadas por permisos distintos (configuracion.editar vs
 * configuracion.ver/editar), asi que un 403 en una no debe ocultar la otra
 * ni el resto de la pantalla (mismo criterio que antes tenia el perfil de
 * Preferencias con esta misma seccion). El tab Licencia no tiene permiso
 * propio -- cualquier usuario autenticado ve el estado de la licencia de
 * su tenant (ver LicenciaLocalController).
 */
@Component({
  selector: 'nucleo-configuracion',
  standalone: true,
  imports: [AlertComponent, BadgeComponent, BtnEnviarComponent, CampoComponent, ConfiguracionFormComponent, DatosComponent, ConfiguracionSeguridadFormComponent, FechaHoraPipe, FechaPipe, FormsModule, PageComponent, PageHeaderComponent, PerfilGiroComponent, RecordTabsComponent, SectionComponent, SkeletonComponent],
  templateUrl: './configuracion.component.html',
  styleUrl: './configuracion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracionComponent implements OnInit {
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly toast = inject(ToastService);
  private readonly paletaTenant = inject(PaletaTenantService);
  private readonly sesion = inject(SesionActualService);
  private readonly authState = inject(AuthStateService, { optional: true });
  private readonly route = inject(ActivatedRoute);
  private readonly registro = inject(REGISTRO_NAVEGACION);

  @ViewChild(ConfiguracionFormComponent) private formulario?: ConfiguracionFormComponent;
  @ViewChild(ConfiguracionSeguridadFormComponent) private formularioSeguridad?: ConfiguracionSeguridadFormComponent;

  protected readonly tabInicial = this.route.snapshot.queryParamMap.get('tab') === 'licencia' ? 1 : 0;

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Empresa', icon: 'pi pi-briefcase' },
    { label: 'Licencia', icon: 'pi pi-verified' },
    { label: 'Giro', icon: 'pi pi-shop' },
  ];

  protected readonly cargando = signal(true);
  protected readonly visible = signal(false);
  protected readonly configuracion = signal<ConfiguracionTenant | null>(null);
  protected readonly guardando = signal(false);

  protected readonly seguridadVisible = signal(false);
  protected readonly seguridadConfiguracion = signal<ConfiguracionSeguridad | null>(null);
  protected readonly guardandoSeguridad = signal(false);

  protected readonly licenciaCargando = signal(true);
  protected readonly licencia = signal<LicenciaLocal | null>(null);
  protected readonly codigoActivacion = signal('');
  protected readonly activando = signal(false);
  protected readonly errorActivacion = signal('');
  protected readonly licenciaSesion = computed(() => this.sesion.licencia());
  protected readonly plan = computed(() => this.sesion.sesion()?.plan ?? null);
  protected readonly limites = computed(() => this.sesion.sesion()?.limites ?? null);
  protected readonly puedeActivar = computed(() => (this.sesion.sesion()?.permisos ?? []).includes('licencia.activar'));
  // El estado normal de la licencia no lleva badge (UI-06), pero es el dato principal de la
  // pestana: se dice en texto.
  protected readonly licenciaEnEstadoNormal = computed(() => {
    const licencia = this.licencia();

    return licencia !== null && estadoVisual('licencia', licencia.estado) === null;
  });
  protected readonly estadoPagina = computed<EstadoPagina>(() => (this.cargando() ? 'cargando' : 'listo'));

  ngOnInit(): void {
    this.configuracionService.obtener().subscribe({
      next: (configuracion) => {
        this.configuracion.set(configuracion);
        this.visible.set(true);
        this.cargando.set(false);
      },
      error: () => {
        this.visible.set(false);
        this.cargando.set(false);
      },
    });

    this.configuracionService.obtenerSeguridad().subscribe({
      next: (configuracion) => {
        this.seguridadConfiguracion.set(configuracion);
        this.seguridadVisible.set(true);
      },
      error: () => this.seguridadVisible.set(false),
    });

    this.cargarLicencia();
  }

  private cargarLicencia(): void {
    this.licenciaCargando.set(true);
    this.configuracionService.obtenerLicencia().subscribe({
      next: (licencia) => {
        this.licencia.set(licencia);
        this.licenciaCargando.set(false);
      },
      // 404 (tenant sin licencia registrada) es una respuesta valida, no un
      // error de la pantalla -- se refleja mostrando "sin licencia", nunca
      // ocultando el tab (a diferencia de las secciones gateadas por
      // permiso, aqui no hay nada que ocultar: cualquier usuario
      // autenticado puede ver que no hay licencia).
      error: () => {
        this.licencia.set(null);
        this.licenciaCargando.set(false);
      },
    });
  }

  protected onActivar(): void {
    const codigo = this.codigoActivacion().trim().toUpperCase();
    if (codigo === '' || this.activando()) return;

    this.activando.set(true);
    this.errorActivacion.set('');
    this.configuracionService.activar(codigo)
      .pipe(finalize(() => this.activando.set(false)))
      .subscribe({
        next: () => {
          this.codigoActivacion.set('');
          this.toast.success('Licencia activada.');
          this.authState?.refrescarCapacidades();
          this.cargarLicencia();
        },
        error: (error: unknown) => {
          this.errorActivacion.set(mensajeError(error, 'No se pudo activar la licencia.'));
        },
      });
  }

  protected motivoTexto(motivo: string | null): string {
    switch (motivo) {
      case 'revocada':
        return 'La licencia fue revocada por el emisor. Puedes consultar y exportar, pero no guardar cambios.';
      case 'instancia_distinta':
        return 'La licencia pertenece a otra instalación. Usa el código de esta instalación.';
      case 'token_invalido':
        return 'No se pudo verificar la licencia instalada. Revisa la activación.';
      case 'prueba_vencida':
        return 'El periodo de prueba terminó. Puedes consultar y exportar; activa la licencia para volver a guardar cambios.';
      case 'reloj_atrasado':
        return 'El reloj del equipo está atrasado; corrige la fecha y hora del sistema.';
      case 'gracia_agotada':
        return 'La gracia terminó. Activa la licencia para volver a operar.';
      default:
        return 'La licencia está en solo lectura. Puedes consultar y exportar lo autorizado.';
    }
  }


  private readonly etiquetasFeature: Record<string, string> = {
    tpv: 'TPV',
    catalogo: 'Catálogo',
    caja: 'Caja',
    inventario: 'Inventario',
    compras_proveedores: 'Compras y proveedores',
    devoluciones: 'Devoluciones',
    reportes: 'Reportes',
    administracion: 'Administración',
    multicaja: 'Multicaja',
    clientes: 'Clientes',
    apartados: 'Apartados',
    cupones_promociones_mayoreo: 'Cupones, promociones y mayoreo',
    credito_clientes: 'Crédito a clientes',
    cotizaciones: 'Cotizaciones',
    notas_credito: 'Notas de crédito',
    gift_cards: 'Gift cards',
    reportes_csv: 'Exportación CSV',
    cxp: 'Cuentas por pagar',
    ventas_plazos: 'Ventas a plazos',
    produccion: 'Producción',
    multisucursal: 'Multisucursal',
  };

  protected tipoTexto(tipo: string): string {
    return { saas: 'SaaS', pago_unico: 'Pago único', anual: 'Anual', demo: 'Demo' }[tipo] ?? tipo;
  }

  protected etiquetaFeatures(features: readonly string[]): string {
    return features.map((feature) => this.etiquetaFeature(feature)).join(', ');
  }

  private etiquetaFeature(feature: string): string {
    const entrada = this.registro.find((item) => item.feature === feature);
    if (entrada !== undefined) return entrada.nombre;
    return this.etiquetasFeature[feature] ?? feature;
  }
  protected onGiroAplicado(): void {
    this.authState?.refrescarCapacidades();
  }

  onGuardar(payload: ConfiguracionTenantFormPayload): void {
    if (this.guardando()) {
      return;
    }
    this.guardando.set(true);

    this.configuracionService.actualizar(payload).subscribe({
      next: (configuracion) => {
        this.configuracion.set(configuracion);
        this.guardando.set(false);
        this.paletaTenant.confirmar(configuracion.paleta);
        this.toast.success('Configuración guardada.');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        }
        this.toast.error(mensajeError(error, 'No se pudo guardar la configuración.'));
      },
    });
  }

  onGuardarSeguridad(payload: ConfiguracionSeguridad): void {
    this.guardandoSeguridad.set(true);

    this.configuracionService.actualizarSeguridad(payload).subscribe({
      next: (configuracion) => {
        this.seguridadConfiguracion.set(configuracion);
        this.guardandoSeguridad.set(false);
        this.toast.success('Configuración guardada.');
      },
      error: (error: HttpErrorResponse) => {
        this.guardandoSeguridad.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formularioSeguridad?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo guardar la configuración.');
        }
      },
    });
  }
}
