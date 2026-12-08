<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Resources;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Paleta;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ConfiguracionTenant
 */
class ConfiguracionTenantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'cupon_combinable_con_promociones' => $this->cupon_combinable_con_promociones,
            'tasa_iva_default' => DecimalApi::tasa($this->tasa_iva_default),
            'moneda' => $this->moneda,
            'paleta' => $this->paleta ?? Paleta::Nianva,
            'margen_descuento_supervisor' => DecimalApi::dinero($this->margen_descuento_supervisor ?? ConfiguracionTenant::MARGEN_DESCUENTO_SUPERVISOR_DEFAULT),
            'margen_objetivo' => $this->margen_objetivo === null ? null : DecimalApi::dinero($this->margen_objetivo),
            'umbral_descuadre_supervisor' => DecimalApi::dinero($this->umbral_descuadre_supervisor ?? ConfiguracionTenant::UMBRAL_DESCUADRE_SUPERVISOR_DEFAULT),
            'zona_horaria' => $this->zona_horaria,
            'mensaje_ticket' => $this->mensaje_ticket,
            'logo_url' => $this->logo_url,
            'mostrar_rfc' => $this->mostrar_rfc,
            'mostrar_telefono' => $this->mostrar_telefono,
            'mostrar_correo' => $this->mostrar_correo,
            'backup_auto' => $this->backup_auto,
            /** @var 'diario'|'semanal'|'mensual' */
            'backup_frecuencia' => $this->backup_frecuencia,
            'backup_ultimo' => $this->backup_ultimo,
            'codigo_barras_automatico' => $this->codigo_barras_automatico,
            'dias_aviso_caducidad' => $this->dias_aviso_caducidad,
            'perfil_giro' => $this->perfil_giro,
        ];
    }
}
