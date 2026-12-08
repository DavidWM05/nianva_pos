<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Resources;

use App\Modules\Nucleo\Dtos\SesionDto;
use App\Modules\Nucleo\Support\Paleta;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * GET /sesion (API-09). El usuario se serializa con UsuarioResource, la misma forma que
 * /user y el login. La terminal es null hasta que se selecciona una para la sesión (ver
 * ObtenerSesion).
 *
 * @property SesionDto $resource
 */
class SesionResource extends JsonResource
{
    /**
     * @return array{
     *     usuario: UsuarioResource,
     *     sucursal: array{id: int, nombre: string}|null,
     *     terminal: array{id: int, nombre: string, sucursal_id: int}|null,
     *     plan?: array{codigo: string, nombre: string, features: list<string>}|null,
     *     limites?: array{terminales: array{maximo: int, uso: int}, sucursales: array{maximo: int, uso: int}}|null,
     *     permisos: list<string>,
     *     modulos_activos: list<string>,
     *     regional: array{locale: string, moneda: string, zona_horaria: string},
     *     licencia: array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|null, gracia_hasta: string|null, soporte_hasta: string|null}|null,
     *     perfil_giro: array{clave: string, nombre: string}|null
     * }
     */
    // F7-PRUEBA: el contrato incluye prueba_hasta y el motivo prueba_vencida.
    /**
     * @return array{
     *     usuario: UsuarioResource,
     *     sucursal: array{id: int, nombre: string}|null,
     *     terminal: array{id: int, nombre: string, sucursal_id: int}|null,
     *     plan?: array{codigo: string, nombre: string, features: list<string>}|null,
     *     limites?: array{terminales: array{maximo: int, uso: int}, sucursales: array{maximo: int, uso: int}}|null,
     *     permisos: list<string>,
     *     modulos_activos: list<string>,
     *     regional: array{locale: string, moneda: string, zona_horaria: string},
     *     licencia: array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|null, gracia_hasta: string|null, soporte_hasta: string|null, prueba_hasta: string|null}|null,
     *     perfil_giro: array{clave: string, nombre: string}|null
     * }
     */
    // F7-CIERRE: el motivo también puede indicar un reloj atrasado en anual o demo.
    /**
     * @return array{
     *     usuario: UsuarioResource,
     *     sucursal: array{id: int, nombre: string}|null,
     *     terminal: array{id: int, nombre: string, sucursal_id: int}|null,
     *     plan?: array{codigo: string, nombre: string, features: list<string>}|null,
     *     limites?: array{terminales: array{maximo: int, uso: int}, sucursales: array{maximo: int, uso: int}}|null,
     *     permisos: list<string>,
     *     modulos_activos: list<string>,
     *     regional: array{locale: string, moneda: string, zona_horaria: string},
     *     licencia: array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|'reloj_atrasado'|null, gracia_hasta: string|null, soporte_hasta: string|null, prueba_hasta: string|null}|null,
     *     paleta: Paleta,
     *     tpv: array{perfil_operativo: 'retail'|'tecnico'|'rapida'|'medida'|'general', vista_catalogo: 'cuadricula'|'lista'|'express', densidad: 'comoda'|'compacta', mostrar_imagenes: bool, mostrar_sku: bool, mostrar_existencias: bool, modo_tactil: bool, ancho_carrito: int, minutos_bloqueo: int|null, formato_impresion: '58mm'|'80mm'|'carta', impresion_automatica: bool, mostrar_confirmacion: bool, sonidos_activos: bool, metodo_pago_predeterminado_id: int|null, atributos_visibles: list<int>, herramientas: list<'consulta_precio'|'descuentos'|'devoluciones'|'historial'|'caja'|'bloqueo'>}|null,
     *     perfil_giro: array{clave: string, nombre: string}|null,
     *     minutos_inactividad: int
     * }
     */
    public function toArray(Request $request): array
    {
        $sesion = $this->resource;

        return [
            'usuario' => new UsuarioResource($sesion->usuario),
            'sucursal' => $sesion->sucursal,
            'terminal' => $sesion->terminal,
            'plan' => $sesion->plan,
            'limites' => $sesion->limites,
            'permisos' => $sesion->permisos,
            'modulos_activos' => $sesion->modulosActivos,
            'regional' => $sesion->regional,
            'paleta' => $sesion->paleta,
            'tpv' => $sesion->tpv,
            'licencia' => $sesion->licencia,
            'perfil_giro' => $sesion->perfilGiro,
            'minutos_inactividad' => $sesion->minutosInactividad,
        ];
    }

    public function withResponse(Request $request, JsonResponse $response): void
    {
        $response->headers->set('Cache-Control', 'no-store, private');
    }
}
