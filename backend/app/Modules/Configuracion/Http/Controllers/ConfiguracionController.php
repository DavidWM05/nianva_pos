<?php

namespace App\Modules\Configuracion\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Configuracion\Http\Requests\ActualizarConfiguracionRequest;
use App\Modules\Configuracion\Http\Resources\ConfiguracionTenantResource;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Configuracion\Support\PerfilesGiro;
use App\Modules\Nucleo\Support\DecimalApi;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * Un solo registro por tenant (ConfiguracionTenant::actual(), sembrado
 * automaticamente al crear el tenant -- ver Configuracion\Observers\
 * TenantObserver), no una lista -- por eso show()/update() no reciben
 * ningun id, a diferencia del resto de los controllers de este proyecto.
 * Sin logo por archivo todavia: logo_url es solo texto (una URL) por
 * ahora, la subida de archivo queda para despues (ver el reporte).
 */
class ConfiguracionController extends Controller
{
    public function show(Request $request)
    {
        $configuracion = ConfiguracionTenant::actual();

        if (! $configuracion) {
            abort(404, 'No hay un tenant activo.');
        }

        return new ConfiguracionTenantResource($configuracion);
    }

    public function update(ActualizarConfiguracionRequest $request)
    {
        $configuracion = $request->configuracion();
        $configuracion->update($request->toDto()->datosPresentes());

        return new ConfiguracionTenantResource($configuracion);
    }

    /**
     * Subconjunto de la configuracion que otros modulos necesitan leer sin
     * tener el permiso configuracion.editar (ej. Inventario, para saber si
     * debe autogenerar el codigo de barras de una variante nueva -- ver
     * ProductoVarianteController). A proposito sin middleware `permiso:`
     * (mismo patron que AuditoriaController::index()): son banderas de
     * bajo riesgo, no el registro completo de configuracion.
     */
    #[QueryParameter('inventario', type: 'boolean', description: 'También publica los días de aviso de caducidad, el margen objetivo y la tasa de IVA del negocio.')]
    public function publica(Request $request)
    {
        $configuracion = ConfiguracionTenant::actual();

        /** @var array{codigo_barras_automatico: bool, dias_aviso_caducidad?: int, margen_objetivo?: string|null, tasa_iva_default?: string, unidad_por_defecto?: string} $datos */
        $datos = ['codigo_barras_automatico' => (bool) ($configuracion?->codigo_barras_automatico ?? false)];
        if ($request->boolean('inventario')) {
            $datos['dias_aviso_caducidad'] = $configuracion->dias_aviso_caducidad ?? 30;
            // D18: el precio sugerido de inventario necesita el margen objetivo y el IVA del negocio.
            $datos['margen_objetivo'] = $configuracion?->margen_objetivo === null ? null : DecimalApi::dinero($configuracion->margen_objetivo);
            $datos['tasa_iva_default'] = DecimalApi::tasa($configuracion->tasa_iva_default ?? '16.0000');
            // D5: abreviatura de la unidad con que nace una variante: la del perfil, o pieza.
            $datos['unidad_por_defecto'] = PerfilesGiro::unidadPorDefecto($configuracion?->perfil_giro);
        }

        return response()->json($datos);
    }
}
