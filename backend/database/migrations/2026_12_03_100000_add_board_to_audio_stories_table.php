<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('audio_stories') || Schema::hasColumn('audio_stories', 'board')) {
            return;
        }

        Schema::table('audio_stories', function (Blueprint $table) {
            $table->string('board', 40)->nullable()->after('section');
            $table->index(['board', 'sort_order']);
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('audio_stories') || ! Schema::hasColumn('audio_stories', 'board')) {
            return;
        }

        Schema::table('audio_stories', function (Blueprint $table) {
            $table->dropIndex(['board', 'sort_order']);
            $table->dropColumn('board');
        });
    }
};
