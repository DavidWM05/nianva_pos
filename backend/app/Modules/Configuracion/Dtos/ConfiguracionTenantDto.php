<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Dtos;

use App\Modules\Nucleo\Support\Paleta;

final readonly class ConfiguracionTenantDto
{
    /**
     * @param  list<string>  $presentes
     */
    public function __construct(
        public string $moneda,
        public ?string $zonaHoraria,
        public ?string $mensajeTicket,
        public ?string $logoUrl,
        public bool $mostrarRfc,
        public bool $mostrarTelefono,
        public bool $mostrarCorreo,
        public bool $backupAuto,
        public string $backupFrecuencia,
        public bool $codigoBarrasAutomatico,
        private array $presentes,
        public ?string $tasaIvaDefault = null,
        public ?bool $cuponCombinableConPromociones = null,
        public ?string $margenDescuentoSupervisor = null,
        public ?string $umbralDescuadreSupervisor = null,
        public ?int $diasAvisoCaducidad = null,
        public ?Paleta $paleta = null,
        public ?string $margenObjetivo = null,
        public ?bool $pesoVariableActivo = null,
        public ?int $pesoVariablePrefijoDesde = null,
        public ?int $pesoVariablePrefijoHasta = null,
        public ?int $pesoVariableDigitosPlu = null,
        public ?string $pesoVariableValor = null,
        public ?bool $cierreCiego = null,
    ) {}

    /**
     * @return list<string>
     */
    public function camposPresentes(): array
    {
        return $this->presentes;
    }

    /**
     * @return array<string, mixed>
     */
    public function datosPresentes(): array
    {
        $datos = [];

        if (in_array('moneda', $this->presentes, true)) {
            $datos['moneda'] = $this->moneda;
        }
        if (in_array('zona_horaria', $this->presentes, true)) {
            $datos['zona_horaria'] = $this->zonaHoraria;
        }
        if (in_array('mensaje_ticket', $this->presentes, true)) {
            $datos['mensaje_ticket'] = $this->mensajeTicket;
        }
        if (in_array('logo_url', $this->presentes, true)) {
            $datos['logo_url'] = $this->logoUrl;
        }
        if (in_array('mostrar_rfc', $this->presentes, true)) {
            $datos['mostrar_rfc'] = $this->mostrarRfc;
        }
        if (in_array('mostrar_telefono', $this->presentes, true)) {
            $datos['mostrar_telefono'] = $this->mostrarTelefono;
        }
        if (in_array('mostrar_correo', $this->presentes, true)) {
            $datos['mostrar_correo'] = $this->mostrarCorreo;
        }
        if (in_array('backup_auto', $this->presentes, true)) {
            $datos['backup_auto'] = $this->backupAuto;
        }
        if (in_array('backup_frecuencia', $this->presentes, true)) {
            $datos['backup_frecuencia'] = $this->backupFrecuencia;
        }
        if (in_array('codigo_barras_automatico', $this->presentes, true)) {
            $datos['codigo_barras_automatico'] = $this->codigoBarrasAutomatico;
        }

        if (in_array('tasa_iva_default', $this->presentes, true)) {
            $datos['tasa_iva_default'] = $this->tasaIvaDefault;
        }

        if (in_array('cupon_combinable_con_promociones', $this->presentes, true)) {
            $datos['cupon_combinable_con_promociones'] = $this->cuponCombinableConPromociones;
        }

        if (in_array('margen_objetivo', $this->presentes, true)) {
            $datos['margen_objetivo'] = $this->margenObjetivo;
        }
        if (in_array('margen_descuento_supervisor', $this->presentes, true)) {
            $datos['margen_descuento_supervisor'] = $this->margenDescuentoSupervisor;
        }
        if (in_array('umbral_descuadre_supervisor', $this->presentes, true)) {
            $datos['umbral_descuadre_supervisor'] = $this->umbralDescuadreSupervisor;
        }

        if ($this->paleta !== null) {
            $datos['paleta'] = $this->paleta->value;
        }

        if (in_array('dias_aviso_caducidad', $this->presentes, true)) {
            $datos['dias_aviso_caducidad'] = $this->diasAvisoCaducidad;
        }

        // D20 y D25: ninguno admite null; si llegó, trae valor.
        foreach ([
            'peso_variable_activo' => $this->pesoVariableActivo,
            'peso_variable_prefijo_desde' => $this->pesoVariablePrefijoDesde,
            'peso_variable_prefijo_hasta' => $this->pesoVariablePrefijoHasta,
            'peso_variable_digitos_plu' => $this->pesoVariableDigitosPlu,
            'peso_variable_valor' => $this->pesoVariableValor,
            'cierre_ciego' => $this->cierreCiego,
        ] as $campo => $valor) {
            if (in_array($campo, $this->presentes, true)) {
                $datos[$campo] = $valor;
            }
        }

        return $datos;
    }
}
