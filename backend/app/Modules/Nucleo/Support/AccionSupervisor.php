<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Support;

enum AccionSupervisor: string
{
    case AnularVenta = 'ventas.anular';
    case DescuentoVenta = 'ventas.descuento';
    case CreditoExcedido = 'ventas.credito_excedido';
    case CancelarApartado = 'apartados.cancelar';
    case CerrarCaja = 'caja.cerrar';
    case CerrarCajaRemota = 'caja.cerrar_remota';
    case AbrirCajaTardia = 'caja.abrir_tardia';
    case Reembolsar = 'devoluciones.reembolsar';
    case MovimientoEfectivo = 'caja.movimiento_efectivo';

    public function permiso(): string
    {
        return match ($this) {
            self::DescuentoVenta => 'ventas.autorizar_descuento',
            self::CreditoExcedido => 'ventas.credito',
            self::Reembolsar => 'devoluciones.crear',
            self::AbrirCajaTardia => 'caja.abrir',
            self::MovimientoEfectivo => 'caja.retirar',
            default => $this->value,
        };
    }
}
