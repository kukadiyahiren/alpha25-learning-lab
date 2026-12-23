<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('audio_stories')) {
            return;
        }

        Schema::table('audio_stories', function (Blueprint $table) {
            if (! Schema::hasColumn('audio_stories', 'category')) {
                $table->string('category', 100)->nullable()->after('board');
            }
            if (! Schema::hasColumn('audio_stories', 'pronunciation')) {
                $table->string('pronunciation', 255)->nullable()->after('category');
            }
            if (! Schema::hasColumn('audio_stories', 'meaning')) {
                $table->string('meaning', 255)->nullable()->after('pronunciation');
            }
        });

        $path = database_path('data/vocabulary-sample.json');
        if (! is_file($path)) {
            return;
        }

        $exists = DB::table('audio_stories')->where('section', 'vocabulary')->exists();
        if ($exists) {
            return;
        }

        $words = json_decode((string) file_get_contents($path), true);
        if (! is_array($words)) {
            return;
        }

        $now = now();
        $rows = [];
        foreach ($words as $index => $word) {
            $spelling = trim((string) ($word['spelling'] ?? ''));
            $category = trim((string) ($word['category'] ?? ''));
            if ($spelling === '' || $category === '') {
                continue;
            }
            $meaning = trim((string) ($word['meaning'] ?? ''));
            $rows[] = [
                'section' => 'vocabulary',
                'board' => null,
                'category' => $category,
                'pronunciation' => trim((string) ($word['pronunciation'] ?? '')) ?: null,
                'meaning' => $meaning !== '' ? $meaning : null,
                'language' => 'English',
                'title' => $spelling,
                'body' => $meaning !== '' ? $meaning : null,
                'sort_order' => $index + 1,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('audio_stories')->insert($chunk);
        }
    }

    public function down(): void
    {
        if (! Schema::hasTable('audio_stories')) {
            return;
        }

        DB::table('audio_stories')->where('section', 'vocabulary')->delete();

        Schema::table('audio_stories', function (Blueprint $table) {
            foreach (['meaning', 'pronunciation', 'category'] as $column) {
                if (Schema::hasColumn('audio_stories', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
