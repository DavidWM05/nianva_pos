<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Requests;

use App\Modules\Configuracion\Dtos\ConfiguracionTenantDto;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\Paleta;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ActualizarConfiguracionRequest extends SolicitudNegocio
{
    private ?ConfiguracionTenant $configuracionActual = null;

    public function authorize(): bool
    {
        $this->configuracionActual = ConfiguracionTenant::actual();

        if ($this->configuracionActual === null) {
            abort(404, 'No hay un tenant activo.');
        }

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'cupon_combinable_con_promociones' => ['sometimes', 'boolean'],
            'tasa_iva_default' => ['sometimes', 'numeric', 'decimal:0,4', 'regex:/\A(?:0|8|16)(?:\.0{1,4})?\z/'],
            'paleta' => ['sometimes', 'required', 'string', Rule::in(Paleta::cases())],
            'moneda' => ['required', 'string', 'max:5'],
            'margen_descuento_supervisor' => ['sometimes', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'dias_aviso_caducidad' => ['sometimes', 'integer', 'min:0', 'max:65535'],
            // D18: null apaga el precio sugerido; 100 dividiría entre cero en costo / (1 - margen).
            'margen_objetivo' => ['sometimes', 'nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:99.99'],
            // D20: el rango de prefijos de circulación restringida (20 a 29) y cómo se lee el valor.
            'peso_variable_activo' => ['sometimes', 'boolean'],
            'peso_variable_prefijo_desde' => ['sometimes', 'integer', 'between:20,29'],
            'peso_variable_prefijo_hasta' => ['sometimes', 'integer', 'between:20,29'],
            'peso_variable_digitos_plu' => ['sometimes', 'integer', 'in:4,5'],
            'peso_variable_valor' => ['sometimes', 'string', 'in:peso,importe'],
            // D25: el cajero cierra sin ver el esperado; lo ve quien tenga caja.ver_esperado.
            'cierre_ciego' => ['sometimes', 'boolean'],
            'umbral_descuadre_supervisor' => ['sometimes', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'zona_horaria' => ['sometimes', 'string', 'timezone:all'],
            'mensaje_ticket' => ['nullable', 'string'],
            'logo_url' => ['nullable', 'string', 'max:500', 'url'],
            'mostrar_rfc' => ['required', 'boolean'],
            'mostrar_telefono' => ['required', 'boolean'],
            'mostrar_correo' => ['required', 'boolean'],
            'backup_auto' => ['required', 'boolean'],
            'backup_frecuencia' => ['required', Rule::in(['diario', 'semanal', 'mensual'])],
            'codigo_barras_automatico' => ['required', 'boolean'],
        ];
    }

    /** @return list<callable(Validator): void> */
    public function after(): array
    {
        return [function (Validator $validador): void {
            $datos = $validador->getData();
            $llegaDesde = array_key_exists('peso_variable_prefijo_desde', $datos);
            $llegaHasta = array_key_exists('peso_variable_prefijo_hasta', $datos);
            if ((! $llegaDesde && ! $llegaHasta) || $validador->errors()->hasAny(['peso_variable_prefijo_desde', 'peso_variable_prefijo_hasta'])) {
                return;
            }
            // Si llega un solo extremo, el otro es el guardado.
            $desde = $llegaDesde ? (int) $datos['peso_variable_prefijo_desde'] : $this->configuracion()->peso_variable_prefijo_desde;
            $hasta = $llegaHasta ? (int) $datos['peso_variable_prefijo_hasta'] : $this->configuracion()->peso_variable_prefijo_hasta;
            if ($hasta < $desde) {
                $validador->errors()->add($llegaHasta ? 'peso_variable_prefijo_hasta' : 'peso_variable_prefijo_desde', 'El prefijo final no puede ser menor que el inicial.');
            }
        }];
    }

    public function configuracion(): ConfiguracionTenant
    {
        if ($this->configuracionActual === null) {
            abort(404, 'No hay un tenant activo.');
        }

        return $this->configuracionActual;
    }

    public function toDto(): ConfiguracionTenantDto
    {
        $v = $this->validated();

        return new ConfiguracionTenantDto(
            moneda: (string) $v['moneda'],
            paleta: isset($v['paleta']) ? Paleta::from((string) $v['paleta']) : null,
            zonaHoraria: isset($v['zona_horaria']) ? (string) $v['zona_horaria'] : null,
            mensajeTicket: isset($v['mensaje_ticket']) ? (string) $v['mensaje_ticket'] : null,
            logoUrl: isset($v['logo_url']) ? (string) $v['logo_url'] : null,
            mostrarRfc: (bool) $v['mostrar_rfc'],
            mostrarTelefono: (bool) $v['mostrar_telefono'],
            mostrarCorreo: (bool) $v['mostrar_correo'],
            backupAuto: (bool) $v['backup_auto'],
            backupFrecuencia: (string) $v['backup_frecuencia'],
            codigoBarrasAutomatico: (bool) $v['codigo_barras_automatico'],
            presentes: array_keys($v),
            margenObjetivo: isset($v['margen_objetivo']) ? (string) $v['margen_objetivo'] : null,
            pesoVariableActivo: isset($v['peso_variable_activo']) ? (bool) $v['peso_variable_activo'] : null,
            pesoVariablePrefijoDesde: isset($v['peso_variable_prefijo_desde']) ? (int) $v['peso_variable_prefijo_desde'] : null,
            pesoVariablePrefijoHasta: isset($v['peso_variable_prefijo_hasta']) ? (int) $v['peso_variable_prefijo_hasta'] : null,
            pesoVariableDigitosPlu: isset($v['peso_variable_digitos_plu']) ? (int) $v['peso_variable_digitos_plu'] : null,
            pesoVariableValor: isset($v['peso_variable_valor']) ? (string) $v['peso_variable_valor'] : null,
            cierreCiego: isset($v['cierre_ciego']) ? (bool) $v['cierre_ciego'] : null,
            margenDescuentoSupervisor: isset($v['margen_descuento_supervisor']) ? (string) $v['margen_descuento_supervisor'] : null,
            diasAvisoCaducidad: isset($v['dias_aviso_caducidad']) ? (int) $v['dias_aviso_caducidad'] : null,
            umbralDescuadreSupervisor: isset($v['umbral_descuadre_supervisor']) ? (string) $v['umbral_descuadre_supervisor'] : null,
            cuponCombinableConPromociones: isset($v['cupon_combinable_con_promociones']) ? (bool) $v['cupon_combinable_con_promociones'] : null,
            tasaIvaDefault: isset($v['tasa_iva_default']) ? (string) $v['tasa_iva_default'] : null,
        );
    }
}
