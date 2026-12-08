<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\ProductoVarianteDto;
use App\Modules\Inventario\Models\AtributoValor;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Support\CamposProductoVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use Illuminate\Validation\ValidationException;

class GuardarProductoVarianteRequest extends SolicitudNegocio
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $variante = $this->route('variante');
        $varianteId = $variante instanceof ProductoVariante ? $variante->id : null;

        return CamposProductoVariante::reglas(
            $this->tenantId(), $varianteId,
            $variante instanceof ProductoVariante && (bool) ConfiguracionTenant::actual()?->getAttribute('codigo_barras_automatico'),
        );
    }

    public function toDto(): ProductoVarianteDto
    {
        $v = $this->validated();

        $valores = null;
        if (array_key_exists('valores', $v)) {
            $valores = array_values(array_map('intval', (array) $v['valores']));
            $atributos = AtributoValor::query()->whereIn('id', $valores)->pluck('atributo_id');
            if ($atributos->count() !== $atributos->unique()->count()) {
                throw ValidationException::withMessages(['valores' => ['Elige un solo valor por atributo.']]);
            }
        }

        return new ProductoVarianteDto(
            codigoBarras: isset($v['codigo_barras']) ? (string) $v['codigo_barras'] : null,
            presentes: array_values(array_diff(array_keys($v), ['valores'])),
            precioVenta: isset($v['precio_venta']) ? (string) $v['precio_venta'] : null,
            costo: isset($v['costo']) ? (string) $v['costo'] : null,
            valores: $valores,
            generarCodigoBarras: $this->boolean('generar_codigo_barras'),
            plu: isset($v['plu']) ? (string) $v['plu'] : null,
            unidadMedidaId: isset($v['unidad_medida_id']) ? (int) $v['unidad_medida_id'] : null,
        );
    }
}
