<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\ProductoDto;
use App\Modules\Inventario\Exceptions\CategoriaInactivaException;
use App\Modules\Inventario\Exceptions\DepartamentoInactivoException;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Support\CamposProducto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;

/**
 * Alta con costo obligatorio y edición parcial con costo opcional.
 *
 * @ignoreSchema evita compartir el cuerpo entre POST y PUT: cada operación
 * documenta sus reglas reales, como GuardarUsuarioRequest.
 * @ignoreSchema
 */
class GuardarProductoRequest extends SolicitudNegocio
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $tenantId = $this->tenantId();
        $producto = $this->route('producto');
        $tipo = $this->input('tipo', $producto instanceof Producto ? $producto->tipo : 'inventariable');

        return CamposProducto::reglas($tenantId, $this->isMethod('post'), $tipo, $this->boolean('maneja_lotes'));
    }

    public function toDto(): ProductoDto
    {
        $v = $this->validated();
        if ($this->isMethod('post')) {
            $tenantId = $this->tenantId();
            if (isset($v['categoria_id']) && Categoria::sinTenant()->where('tenant_id', $tenantId)->whereKey((int) $v['categoria_id'])->where('activo', false)->exists()) {
                throw new CategoriaInactivaException;
            }
            if (isset($v['departamento_id']) && Departamento::sinTenant()->where('tenant_id', $tenantId)->whereKey((int) $v['departamento_id'])->where('activo', false)->exists()) {
                throw new DepartamentoInactivoException;
            }
        }

        return ProductoDto::desdeDatos($v);
    }
}
