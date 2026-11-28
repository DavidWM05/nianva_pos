<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use Tests\TestCase;

final class ConfigLicenciasPruebaTest extends TestCase
{
    /** @var array<string, string|false> */
    private array $originales = [];

    protected function tearDown(): void
    {
        foreach ($this->originales as $clave => $valor) {
            if ($valor === false) {
                putenv($clave);
                unset($_ENV[$clave], $_SERVER[$clave]);
            } else {
                putenv($clave.'='.$valor);
                $_ENV[$clave] = $valor;
                $_SERVER[$clave] = $valor;
            }
        }

        parent::tearDown();
    }

    private function definir(string $clave, string $valor): void
    {
        $this->originales[$clave] ??= getenv($clave);
        putenv($clave.'='.$valor);
        $_ENV[$clave] = $valor;
        $_SERVER[$clave] = $valor;
    }

    public function test_sin_concesion_local_ignora_producto_y_llaves_de_prueba(): void
    {
        $this->definir('LICENCIAS_PERMITIR_CONCESION_LOCAL', 'false');
        $this->definir('LICENCIAS_PRODUCTO_ID', '999');
        $this->definir('LICENCIAS_LLAVES', sys_get_temp_dir());

        $config = require config_path('licencias.php');
        $esperadas = collect(glob(resource_path('licencias/*.pem')) ?: [])
            ->mapWithKeys(fn (string $ruta): array => [pathinfo($ruta, PATHINFO_FILENAME) => $ruta])
            ->all();

        $this->assertNull($config['producto_id']);
        $this->assertSame($esperadas, $config['llaves']);
    }

    public function test_sin_concesion_local_ignora_las_concesiones_por_tenant(): void
    {
        $this->definir('LICENCIAS_PERMITIR_CONCESION_LOCAL', 'false');
        $this->definir('POS_CONCESIONES_TENANT', '{"1":{"plan_codigo":"pro","features":["tpv"],"cuotas":{"terminales":1,"sucursales":1}}}');

        $config = require config_path('planes.php');

        $this->assertSame([], $config['concesiones']);
    }
}
