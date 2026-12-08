<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\ProductoDto;
use App\Modules\Inventario\Exceptions\CategoriaInactivaException;
use App\Modules\Inventario\Exceptions\DepartamentoInactivoException;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasTenant;
use Illuminate\Validation\Rule;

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

        return [
            'nombre' => ['required', 'string', 'max:200'],
            'tipo' => ['sometimes', 'in:inventariable,servicio'],
            'descripcion' => ['nullable', 'string'],
            'categoria_id' => ['nullable', 'integer', ReglasTenant::existe('categorias', $tenantId)],
            'departamento_id' => ['nullable', 'integer', ReglasTenant::existe('departamentos', $tenantId)],
            'precio_compra' => [$this->isMethod('post') ? 'required' : 'sometimes', 'numeric', 'decimal:0,2', 'min:0'],
            'precio_venta' => ['nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'tasa_iva' => ['nullable', 'numeric', 'decimal:0,4', 'regex:/\A(?:0|8|16)(?:\.0{1,4})?\z/'],
            'exento_iva' => ['sometimes', 'boolean'],
            'imagen_url' => ['nullable', 'string', 'max:500'],
            'no_resurtible' => ['nullable', 'boolean'],
            'sin_descuento' => ['nullable', 'boolean'],
            'maneja_lotes' => ['sometimes', 'boolean', Rule::prohibitedIf($tipo === 'servicio' && $this->boolean('maneja_lotes'))],
            'dias_aviso_caducidad' => ['nullable', 'integer', 'min:0', 'max:65535'],
        ];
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

        return new ProductoDto(
            nombre: (string) $v['nombre'],
            descripcion: isset($v['descripcion']) ? (string) $v['descripcion'] : null,
            categoriaId: isset($v['categoria_id']) ? (int) $v['categoria_id'] : null,
            departamentoId: isset($v['departamento_id']) ? (int) $v['departamento_id'] : null,
            precioCompra: isset($v['precio_compra']) ? (float) $v['precio_compra'] : null,
            precioVenta: isset($v['precio_venta']) ? (float) $v['precio_venta'] : null,
            imagenUrl: isset($v['imagen_url']) ? (string) $v['imagen_url'] : null,
            noResurtible: isset($v['no_resurtible']) ? (bool) $v['no_resurtible'] : null,
            sinDescuento: isset($v['sin_descuento']) ? (bool) $v['sin_descuento'] : null,
            presentes: array_keys($v),
            tasaIva: isset($v['tasa_iva']) ? (string) $v['tasa_iva'] : null,
            exentoIva: isset($v['exento_iva']) ? (bool) $v['exento_iva'] : null,
            manejaLotes: isset($v['maneja_lotes']) ? (bool) $v['maneja_lotes'] : null,
            diasAvisoCaducidad: isset($v['dias_aviso_caducidad']) ? (int) $v['dias_aviso_caducidad'] : null,
            tipo: $v['tipo'] ?? null,
        );
    }
}
