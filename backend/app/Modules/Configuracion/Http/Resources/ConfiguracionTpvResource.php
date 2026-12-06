<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ConfiguracionTpvResource extends JsonResource
{
    /**
     * @return array{
     *   perfil_operativo: 'retail'|'tecnico'|'rapida'|'medida'|'general',
     *   vista_catalogo: 'cuadricula'|'lista'|'express',
     *   densidad: 'comoda'|'compacta',
     *   mostrar_imagenes: bool, mostrar_sku: bool, mostrar_existencias: bool, modo_tactil: bool,
     *   ancho_carrito: int, minutos_bloqueo: int|null, formato_impresion: '58mm'|'80mm'|'carta', impresion_automatica: bool,
     *   mostrar_confirmacion: bool, sonidos_activos: bool, metodo_pago_predeterminado_id: int|null,
     *   atributos_visibles: list<int>, herramientas: list<'consulta_precio'|'descuentos'|'devoluciones'|'historial'|'caja'|'bloqueo'>,
     *   origen: array<string, 'giro'|'negocio'|'terminal'>
     * }
     */
    public function toArray(Request $request): array
    {
        return $this->resource;
    }
}
