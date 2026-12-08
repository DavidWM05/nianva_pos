<?php

declare(strict_types=1);

namespace Tests\Feature\Seeders;

use Database\Seeders\Escenarios\EscenariosSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** D30: la tabla de cuentas de los seeders de escenario incluye la contraseña de prueba. */
final class CuentasDeEscenarioTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_tabla_de_cuentas_muestra_la_contrasena(): void
    {
        $this->artisan('db:seed', ['--class' => EscenariosSeeder::class])
            ->expectsOutputToContain('Contraseña')
            ->expectsOutputToContain('admin@ropa.test')
            ->expectsOutputToContain('password-dev-123')
            ->assertSuccessful();
    }
}
