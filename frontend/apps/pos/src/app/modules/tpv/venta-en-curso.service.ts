import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { SesionActualService } from '@nianva/domain-sesion';
import { NotaCredito } from '@nianva/domain-notas-credito';
import { CuponValidacion } from '@nianva/domain-tpv';
import { aCentavos } from '@nianva/ui-format';

import { BloqueoSesionService } from '../../auth/bloqueo-sesion.service';
import type { VistaCatalogoVenta } from './catalogo-venta/catalogo-venta.component';
import { LineasVentaAlmacen } from './lineas-producto/lineas-venta-almacen';

/**
 * La venta en curso vive en memoria de la pestana, no en localStorage ni en
 * el servidor (decision de la especificacion). Se conserva al salir de
 * /tpv/venta y volver, y se limpia al cobrar, cancelar, cerrar sesion o
 * bloquear la terminal.
 * A1: el bloqueo automático conserva la venta hasta desbloquear o cerrar sesión.
 */
@Injectable({ providedIn: 'root' })
export class VentaEnCursoService extends LineasVentaAlmacen {
  private readonly sesionActual = inject(SesionActualService);
  private readonly bloqueo = inject(BloqueoSesionService);
  private ultimoUsuarioId: number | null = null;

  readonly vistaCatalogoElegida = signal<VistaCatalogoVenta | null>(null);
  readonly suspendidaId = signal<string | null>(null);
  readonly clienteId = signal<string | null>(null);
  readonly listaPrecioId = signal<number | null>(null);
  readonly cuponCodigo = signal('');
  readonly cuponAplicado = signal<CuponValidacion | null>(null);
  readonly descuentoManual = signal<number | null>(null);
  readonly giftCardCodigo = signal('');
  readonly giftCardMontoEstimado = signal<number | null>(null);
  readonly notaCreditoSeleccionadaId = signal<string | null>(null);
  readonly notasCreditoDisponibles = signal<NotaCredito[]>([]);

  readonly notasCreditoOpciones = computed(() =>
    this.notasCreditoDisponibles().map((nota) => ({ id: nota.id, label: `${nota.saldo_disponible} disponibles (nota #${nota.id})` })),
  );

  readonly opcionesNotaCredito = computed(() => [
    { label: 'Sin nota de crédito', value: null },
    ...this.notasCreditoOpciones().map((opcion) => ({ label: opcion.label, value: opcion.id })),
  ]);

  readonly montoNotaCredito = computed(() => {
    const nota = this.notasCreditoDisponibles().find((n) => n.id === this.notaCreditoSeleccionadaId());
    return nota ? Math.min(aCentavos(nota.saldo_disponible), aCentavos(this.total())) / 100 : 0;
  });

  readonly descuentoValido = computed(() => {
    const descuento = this.descuentoManual();

    return descuento === null || (descuento >= 0 && aCentavos(descuento) <= aCentavos(this.subtotal()));
  });

  readonly total = computed(() => {
    const descuento = this.cuponAplicado()?.descuento ?? 0;
    const manual = this.descuentoValido() ? (this.descuentoManual() ?? 0) : 0;

    return Math.max(0, aCentavos(this.subtotal()) - aCentavos(descuento) - aCentavos(manual)) / 100;
  });

  constructor() {
    super();
    effect(() => {
      const usuarioId = this.sesionActual.sesion()?.usuario?.id ?? null;
      if (usuarioId === null) {
        if (this.ultimoUsuarioId !== null) this.limpiar();
        this.ultimoUsuarioId = null;

        return;
      }
      if (this.ultimoUsuarioId !== null && this.ultimoUsuarioId !== usuarioId) this.limpiar();
      this.ultimoUsuarioId = usuarioId;
    });
    effect(() => {
      if (this.bloqueo.activa() && this.bloqueo.origen?.() !== 'automatico') this.limpiar();
    });
  }

  limpiar(): void {
    this.vistaCatalogoElegida.set(null);
    this.reiniciar();
    this.suspendidaId.set(null);
    this.clienteId.set(null);
    this.listaPrecioId.set(null);
    this.cuponCodigo.set('');
    this.cuponAplicado.set(null);
    this.descuentoManual.set(null);
    this.giftCardCodigo.set('');
    this.giftCardMontoEstimado.set(null);
    this.notaCreditoSeleccionadaId.set(null);
    this.notasCreditoDisponibles.set([]);
  }
}
