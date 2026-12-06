<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('precio_escalones', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants');
            $table->foreignId('variante_id')->constrained('producto_variantes')->cascadeOnDelete();
            $table->decimal('cantidad_minima', 14, 3);
            $table->decimal('precio', 12, 2);
            $table->timestamps();
            $table->unique(['tenant_id', 'variante_id', 'cantidad_minima']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('precio_escalones');
    }
};
