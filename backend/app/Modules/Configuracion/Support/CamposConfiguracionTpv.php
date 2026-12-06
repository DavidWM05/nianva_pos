<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Support;

use App\Modules\Configuracion\Enums\DensidadTpv;
use App\Modules\Configuracion\Enums\FormatoImpresionTpv;
use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Configuracion\Enums\PerfilOperativoTpv;
use App\Modules\Configuracion\Enums\VistaCatalogoTpv;

final class CamposConfiguracionTpv
{
    public const ENUMS = [
        'perfil_operativo' => PerfilOperativoTpv::class,
        'vista_catalogo' => VistaCatalogoTpv::class,
        'densidad' => DensidadTpv::class,
        'formato_impresion' => FormatoImpresionTpv::class,
    ];

    public const BOOLEANOS = [
        'mostrar_imagenes', 'mostrar_sku', 'mostrar_existencias', 'modo_tactil',
        'impresion_automatica', 'mostrar_confirmacion', 'sonidos_activos',
    ];

    public const LISTAS = ['atributos_visibles', 'herramientas'];

    public const METODO = 'metodo_pago_predeterminado_id';

    /** Las posiciones de la máscara del negocio son persistentes. Los campos nuevos se agregan al final. */
    private const PERSONALIZABLES = [
        'perfil_operativo', 'vista_catalogo', 'densidad', 'formato_impresion',
        'mostrar_imagenes', 'mostrar_sku', 'mostrar_existencias', 'modo_tactil',
        'impresion_automatica', 'mostrar_confirmacion', 'sonidos_activos',
        'ancho_carrito', self::METODO, 'atributos_visibles', 'herramientas',
        'minutos_bloqueo',
    ];

    public static function bit(string $campo): int
    {
        $posicion = array_search($campo, self::PERSONALIZABLES, true);

        return $posicion === false ? 0 : 1 << $posicion;
    }

    /** @return list<string> */
    public static function escalares(): array
    {
        return [...array_keys(self::ENUMS), ...self::BOOLEANOS, 'ancho_carrito', self::METODO, 'minutos_bloqueo'];
    }

    /** @return array<string, bool|int|string|list<string>|list<int>|null> */
    public static function delGiro(?string $clave): array
    {
        $perfil = PerfilesGiro::buscar($clave ?? PerfilesGiro::PREDETERMINADO)
            ?? PerfilesGiro::buscar(PerfilesGiro::PREDETERMINADO);

        return [
            ...($perfil['tpv'] ?? []),
            'formato_impresion' => FormatoImpresionTpv::Ochenta->value,
            'mostrar_imagenes' => true,
            'mostrar_sku' => true,
            'mostrar_existencias' => true,
            'modo_tactil' => false,
            'ancho_carrito' => 34,
            'minutos_bloqueo' => null,
            'impresion_automatica' => false,
            'mostrar_confirmacion' => true,
            'sonidos_activos' => false,
            self::METODO => null,
            'atributos_visibles' => [],
            'herramientas' => array_map(static fn (HerramientaTpv $h): string => $h->value, HerramientaTpv::cases()),
        ];
    }
}
