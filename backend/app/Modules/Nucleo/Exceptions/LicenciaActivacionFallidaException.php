<?php

namespace App\Modules\Nucleo\Exceptions;

use RuntimeException;

/**
 * A diferencia de revalidar() (que tiene el periodo de gracia como red de
 * seguridad, ver LicenciaClienteService), activar() nunca tiene un estado
 * previo del cual caer hacia atras -- si el servidor de licencias no
 * responde o rechaza la activacion, no hay nada que "seguir funcionando
 * con el ultimo estado conocido", asi que esto se propaga como error duro.
 * Solo la usa licencia:activar (CLI) hoy -- no se lanza desde ningun
 * Controller, por eso no extiende ExcepcionNegocio ni declara un error_code
 * HTTP.
 *
 * P2 (correccion): el endpoint HTTP nuevo captura esta excepcion en la
 * Action y la traduce a una excepcion de negocio; la clase conserva su
 * jerarquia de RuntimeException para no cambiar el contrato de la CLI.
 */
class LicenciaActivacionFallidaException extends RuntimeException
{
    public function __construct(string $mensaje, private readonly ?string $motivo = null)
    {
        parent::__construct($mensaje);
    }

    public function motivo(): ?string
    {
        return $this->motivo;
    }
}
