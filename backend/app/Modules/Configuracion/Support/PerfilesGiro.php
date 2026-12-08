<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Support;

/**
 * ARQ-07: los perfiles de giro son datos (app/Modules/Configuracion/PerfilesGiro/*.php), no
 * codigo. Cada archivo define atributos con sus valores, unidades, categorias semilla y modulos
 * sugeridos. Configuracion solo los lee: crearlos en el catalogo es de App\Aplicacion.
 *
 * Fábrica de Inventario: cada perfil también incluye inventario.dias_aviso_caducidad.
 * D24: inventario.peso_variable_activo (opcional) enciende las etiquetas de báscula; avisos son
 * notas para quien elige el perfil (lista vacía si no hay).
 *
 * @phpstan-type Perfil array{inventario: array{dias_aviso_caducidad: int, peso_variable_activo?: bool}, clave: string, nombre: string, atributos: list<array{nombre: string, valores: list<string>}>, unidades: list<array{nombre: string, abreviatura: string, tipo: string}>, categorias: list<string>, modulos_sugeridos: list<string>, tpv: array{perfil_operativo: string, vista_catalogo: string, densidad: string}, avisos: list<string>}
 */
final class PerfilesGiro
{
    public const PREDETERMINADO = 'generico';

    /** @return list<Perfil> */
    public static function todos(): array
    {
        $perfiles = [];
        foreach (glob(dirname(__DIR__).'/PerfilesGiro/*.php') ?: [] as $archivo) {
            /** @var Perfil $perfil */
            $perfil = require $archivo;
            foreach (array_intersect_key(CamposConfiguracionTpv::ENUMS, array_flip(['perfil_operativo', 'vista_catalogo', 'densidad'])) as $campo => $enum) {
                if ($enum::tryFrom($perfil['tpv'][$campo]) === null) {
                    throw new \UnexpectedValueException("Valor de TPV inválido para {$campo} en {$archivo}.");
                }
            }
            $perfiles[] = $perfil;
        }
        usort($perfiles, fn (array $a, array $b) => $a['clave'] === self::PREDETERMINADO ? -1 : ($b['clave'] === self::PREDETERMINADO ? 1 : strcmp($a['nombre'], $b['nombre'])));

        return $perfiles;
    }

    /** @return list<string> */
    public static function claves(): array
    {
        return array_map(fn (array $perfil) => $perfil['clave'], self::todos());
    }

    /** @return Perfil|null */
    public static function buscar(string $clave): ?array
    {
        foreach (self::todos() as $perfil) {
            if ($perfil['clave'] === $clave) {
                return $perfil;
            }
        }

        return null;
    }

    /**
     * D5: la unidad con que nace una variante en la pantalla: la primera del perfil del negocio
     * (kg en carnicería) o, sin perfil o sin unidades, la pieza. Es la abreviatura; la pantalla
     * la busca entre las unidades activas.
     */
    public static function unidadPorDefecto(?string $clave): string
    {
        $perfil = $clave === null ? null : self::buscar($clave);

        return $perfil['unidades'][0]['abreviatura'] ?? 'pz';
    }
}
