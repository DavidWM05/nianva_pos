<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Services;

use App\Modules\Configuracion\Enums\DensidadTpv;
use App\Modules\Configuracion\Enums\FormatoImpresionTpv;
use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Configuracion\Enums\PerfilOperativoTpv;
use App\Modules\Configuracion\Enums\VistaCatalogoTpv;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Configuracion\Models\ConfiguracionTpvTenant;
use App\Modules\Configuracion\Models\ConfiguracionTpvTerminal;
use App\Modules\Configuracion\Support\CamposConfiguracionTpv as Campos;
use App\Modules\Nucleo\Models\MetodoPago;
use Illuminate\Support\Arr;

final class ConfiguracionTpvEfectiva
{
    /** @return array{perfil_operativo: 'retail'|'tecnico'|'rapida'|'medida'|'general', vista_catalogo: 'cuadricula'|'lista'|'express', densidad: 'comoda'|'compacta', mostrar_imagenes: bool, mostrar_sku: bool, mostrar_existencias: bool, modo_tactil: bool, ancho_carrito: int, minutos_bloqueo: int|null, formato_impresion: '58mm'|'80mm'|'carta', impresion_automatica: bool, mostrar_confirmacion: bool, sonidos_activos: bool, metodo_pago_predeterminado_id: int|null, atributos_visibles: list<int>, herramientas: list<'consulta_precio'|'descuentos'|'devoluciones'|'historial'|'caja'|'bloqueo'>, origen: array<string, 'giro'|'negocio'|'terminal'>} */
    public function resolver(int $tenantId, ?int $terminalId = null): array
    {
        $giro = $this->valoresDelGiro($tenantId);
        $negocio = $this->negocio($tenantId);
        $terminal = $terminalId === null ? null : $this->terminal($tenantId, $terminalId);

        $origen = array_fill_keys(array_keys($giro), 'giro');
        $valores = $giro;
        foreach ([$negocio, $terminal] as $nivel) {
            if ($nivel === null) {
                continue;
            }
            $personalizados = $this->personalizados($nivel);
            $valores = array_replace($valores, $personalizados);
            $origen = array_replace($origen, array_fill_keys(
                array_keys($personalizados),
                $nivel instanceof ConfiguracionTpvTenant ? 'negocio' : 'terminal',
            ));
        }

        return [...$this->serializar($valores), 'origen' => $origen];
    }

    /** @return array{perfil_operativo: 'retail'|'tecnico'|'rapida'|'medida'|'general', vista_catalogo: 'cuadricula'|'lista'|'express', densidad: 'comoda'|'compacta', mostrar_imagenes: bool, mostrar_sku: bool, mostrar_existencias: bool, modo_tactil: bool, ancho_carrito: int, minutos_bloqueo: int|null, formato_impresion: '58mm'|'80mm'|'carta', impresion_automatica: bool, mostrar_confirmacion: bool, sonidos_activos: bool, metodo_pago_predeterminado_id: int|null, atributos_visibles: list<int>, herramientas: list<'consulta_precio'|'descuentos'|'devoluciones'|'historial'|'caja'|'bloqueo'>} */
    public function paraSesion(int $tenantId, ?int $terminalId): array
    {
        $resultado = $this->resolver($tenantId, $terminalId);
        unset($resultado['origen']);

        return $resultado;
    }

    /**
     * @param  array<string, bool|int|string|list<string>|list<int>|null>  $valores
     * @return array{perfil_operativo: 'retail'|'tecnico'|'rapida'|'medida'|'general', vista_catalogo: 'cuadricula'|'lista'|'express', densidad: 'comoda'|'compacta', mostrar_imagenes: bool, mostrar_sku: bool, mostrar_existencias: bool, modo_tactil: bool, ancho_carrito: int, minutos_bloqueo: int|null, formato_impresion: '58mm'|'80mm'|'carta', impresion_automatica: bool, mostrar_confirmacion: bool, sonidos_activos: bool, metodo_pago_predeterminado_id: int|null, atributos_visibles: list<int>, herramientas: list<'consulta_precio'|'descuentos'|'devoluciones'|'historial'|'caja'|'bloqueo'>}
     */
    private function serializar(array $valores): array
    {
        return [
            'perfil_operativo' => PerfilOperativoTpv::from($this->cadena($valores['perfil_operativo']))->value,
            'vista_catalogo' => VistaCatalogoTpv::from($this->cadena($valores['vista_catalogo']))->value,
            'densidad' => DensidadTpv::from($this->cadena($valores['densidad']))->value,
            'formato_impresion' => FormatoImpresionTpv::from($this->cadena($valores['formato_impresion']))->value,
            'mostrar_imagenes' => (bool) $valores['mostrar_imagenes'],
            'mostrar_sku' => (bool) $valores['mostrar_sku'],
            'mostrar_existencias' => (bool) $valores['mostrar_existencias'],
            'modo_tactil' => (bool) $valores['modo_tactil'],
            'ancho_carrito' => (int) $valores['ancho_carrito'],
            'minutos_bloqueo' => $valores['minutos_bloqueo'] === null ? null : (int) $valores['minutos_bloqueo'],
            'impresion_automatica' => (bool) $valores['impresion_automatica'],
            'mostrar_confirmacion' => (bool) $valores['mostrar_confirmacion'],
            'sonidos_activos' => (bool) $valores['sonidos_activos'],
            Campos::METODO => $valores[Campos::METODO] === null ? null : (int) $valores[Campos::METODO],
            'atributos_visibles' => array_map(static fn (int|string $id): int => (int) $id, (is_array($valores['atributos_visibles']) ? $valores['atributos_visibles'] : [])),
            'herramientas' => array_map(
                static fn (int|string $clave): string => HerramientaTpv::from((string) $clave)->value,
                (is_array($valores['herramientas']) ? $valores['herramientas'] : []),
            ),
        ];
    }

    private function cadena(mixed $valor): string
    {
        if (! is_string($valor)) {
            throw new \UnexpectedValueException('La configuración TPV contiene un valor de catálogo inválido.');
        }

        return $valor;
    }

    /** @return array<string, bool|int|string|list<string>|list<int>|null> */
    public function valoresDelGiro(int $tenantId): array
    {
        $perfil = ConfiguracionTenant::query()->where('tenant_id', $tenantId)->first()?->perfil_giro;

        return Campos::delGiro($perfil);
    }

    public function negocio(int $tenantId): ?ConfiguracionTpvTenant
    {
        return ConfiguracionTpvTenant::query()->where('tenant_id', $tenantId)->first();
    }

    public function terminal(int $tenantId, int $terminalId): ?ConfiguracionTpvTerminal
    {
        return ConfiguracionTpvTerminal::query()->where('tenant_id', $tenantId)->where('terminal_id', $terminalId)->first();
    }

    /** @return array<string, bool|int|string|list<string>|list<int>|null> */
    public function personalizados(ConfiguracionTpvTenant|ConfiguracionTpvTerminal $fila): array
    {
        $datos = [];
        $campos = Arr::only($fila->attributesToArray(), Campos::escalares());
        foreach ($campos as $campo => $valor) {
            if ($this->personaliza($fila, $campo, $valor !== null)) {
                $datos[$campo] = $valor;
            }
        }

        $metodo = $datos[Campos::METODO] ?? null;
        if ($metodo !== null && ! MetodoPago::query()->whereKey($metodo)->where('activo', true)->exists()) {
            unset($datos[Campos::METODO]);
        }

        if ($this->personaliza($fila, 'atributos_visibles', $fila instanceof ConfiguracionTpvTerminal && (bool) $fila->getAttribute('atributos_personalizados'))) {
            $datos['atributos_visibles'] = $fila->atributos()->pluck('atributo_id')->map(fn ($id): int => (int) $id)->values()->all();
        }
        if ($this->personaliza($fila, 'herramientas', $fila instanceof ConfiguracionTpvTerminal && (bool) $fila->getAttribute('herramientas_personalizadas'))) {
            $datos['herramientas'] = $fila->herramientas()->get()->map(fn ($modelo): string => (string) $modelo->attributesToArray()['herramienta'])->values()->all();
        }

        return $datos;
    }

    private function personaliza(ConfiguracionTpvTenant|ConfiguracionTpvTerminal $fila, string $campo, bool $personalizadoTerminal): bool
    {
        if ($fila instanceof ConfiguracionTpvTerminal) {
            return $personalizadoTerminal;
        }

        return ((int) $fila->getAttribute('campos_personalizados') & Campos::bit($campo)) !== 0;
    }
}
