<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\ProductoRapidoDto;
use App\Modules\Inventario\Support\CamposProducto;
use App\Modules\Inventario\Support\CamposProductoVariante;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Validation\Rule;

/**
 * D4: alta rápida desde el TPV y la compra (D16). Reutiliza las reglas del producto y de la
 * variante; el costo es obligatorio como en el alta normal (un servicio lo manda en 0, D1). La
 * existencia en tienda (D17) solo aplica a un inventariable y entra en la sucursal del usuario.
 */
final class AltaRapidaProductoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tenantId = $this->tenantId();
        $producto = CamposProducto::reglas($tenantId, true, $this->input('tipo'), false);

        return [
            'nombre' => $producto['nombre'],
            'tipo' => ['required', 'in:inventariable,servicio'],
            'categoria_id' => $producto['categoria_id'],
            'precio_venta' => ['required', ...array_values(array_diff($producto['precio_venta'], ['nullable']))],
            'precio_compra' => $producto['precio_compra'],
            'codigo_barras' => CamposProductoVariante::reglas($tenantId, null)['codigo_barras'],
            'unidad_medida_id' => CamposProductoVariante::reglas($tenantId, null)['unidad_medida_id'],
            'existencia' => ['nullable', ...ReglasCantidad::decimal(true), Rule::prohibitedIf($this->input('tipo') === 'servicio')],
        ];
    }

    public function toDto(): ProductoRapidoDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $v = $this->validated();

        return new ProductoRapidoDto(
            $this->tenantId(),
            $usuario->id,
            SucursalOperacion::paraEscritura($usuario, null),
            (string) $v['nombre'],
            (string) $v['tipo'],
            (string) $v['precio_venta'],
            (string) $v['precio_compra'],
            isset($v['categoria_id']) ? (int) $v['categoria_id'] : null,
            isset($v['codigo_barras']) && $v['codigo_barras'] !== '' ? (string) $v['codigo_barras'] : null,
            isset($v['existencia']) ? Cantidad::numero($v['existencia']) : null,
            isset($v['unidad_medida_id']) ? (int) $v['unidad_medida_id'] : null,
        );
    }
}
