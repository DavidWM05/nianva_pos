<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

use App\Modules\Nucleo\Models\ConfiguracionSeguridad;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Paleta;

/**
 * Lo que devuelve ObtenerSesion (API-09). Tipado para que SesionResource y la
 * especificacion OpenAPI conozcan la forma de cada campo.
 */
final readonly class SesionDto
{
    /**
     * @param  array{id: int, nombre: string}|null  $sucursal
     * @param  array{id: int, nombre: string, sucursal_id: int}|null  $terminal
     * @param  array{codigo: string, nombre: string, features: list<string>}|null  $plan
     * @param  array{terminales: array{maximo: int, uso: int}, sucursales: array{maximo: int, uso: int}}|null  $limites
     * @param  array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|null, gracia_hasta: string|null, soporte_hasta: string|null}|null  $licencia
     * @param  array{clave: string, nombre: string}|null  $perfilGiro
     * @param  list<string>  $permisos
     * @param  list<string>  $modulosActivos
     * @param  array{locale: string, moneda: string, zona_horaria: string}  $regional
     */
    // F7-PRUEBA: el contrato incluye prueba_hasta y el motivo prueba_vencida.
    /**
     * @param  array{id: int, nombre: string}|null  $sucursal
     * @param  array{id: int, nombre: string, sucursal_id: int}|null  $terminal
     * @param  array{codigo: string, nombre: string, features: list<string>}|null  $plan
     * @param  array{terminales: array{maximo: int, uso: int}, sucursales: array{maximo: int, uso: int}}|null  $limites
     * @param  array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|null, gracia_hasta: string|null, soporte_hasta: string|null, prueba_hasta: string|null}|null  $licencia
     * @param  array{clave: string, nombre: string}|null  $perfilGiro
     * @param  list<string>  $permisos
     * @param  list<string>  $modulosActivos
     * @param  array{locale: string, moneda: string, zona_horaria: string}  $regional
     */
    // F7-CIERRE: el motivo también puede indicar un reloj atrasado en anual o demo.
    /**
     * @param  array{id: int, nombre: string}|null  $sucursal
     * @param  array{id: int, nombre: string, sucursal_id: int}|null  $terminal
     * @param  array{codigo: string, nombre: string, features: list<string>}|null  $plan
     * @param  array{terminales: array{maximo: int, uso: int}, sucursales: array{maximo: int, uso: int}}|null  $limites
     * @param  array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|'reloj_atrasado'|null, gracia_hasta: string|null, soporte_hasta: string|null, prueba_hasta: string|null}|null  $licencia
     * @param  array{clave: string, nombre: string}|null  $perfilGiro
     * @param  list<string>  $permisos
     * @param  list<string>  $modulosActivos
     * @param  array{locale: string, moneda: string, zona_horaria: string}  $regional
     * @param  array{perfil_operativo: 'retail'|'tecnico'|'rapida'|'medida'|'general', vista_catalogo: 'cuadricula'|'lista'|'express', densidad: 'comoda'|'compacta', mostrar_imagenes: bool, mostrar_sku: bool, mostrar_existencias: bool, modo_tactil: bool, ancho_carrito: int, minutos_bloqueo: int|null, formato_impresion: '58mm'|'80mm'|'carta', impresion_automatica: bool, mostrar_confirmacion: bool, sonidos_activos: bool, metodo_pago_predeterminado_id: int|null, atributos_visibles: list<int>, herramientas: list<'consulta_precio'|'descuentos'|'devoluciones'|'historial'|'caja'|'bloqueo'>}|null  $tpv
     */
    public function __construct(
        public Usuario $usuario,
        public ?array $sucursal,
        public array $permisos,
        public array $modulosActivos,
        public array $regional,
        public ?array $terminal = null,
        public ?array $plan = null,
        public ?array $limites = null,
        public ?array $licencia = null,
        public ?array $perfilGiro = null,
        public Paleta $paleta = Paleta::Nianva,
        public ?array $tpv = null,
        /** D29: minutos sin peticiones tras los que vence la sesión; el frontend avisa uno antes. */
        public int $minutosInactividad = ConfiguracionSeguridad::MINUTOS_INACTIVIDAD_POR_DEFECTO,
    ) {}
}
