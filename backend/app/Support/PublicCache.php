<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

class PublicCache
{
    private const TTL_SECONDS = 86400;

    public static function remember(string $key, callable $callback): mixed
    {
        self::ensureDirectories();

        return self::store()->remember(self::versionedKey($key), self::TTL_SECONDS, $callback);
    }

    public static function json(string $key, callable $callback): Response
    {
        $payload = self::remember('json:'.$key, function () use ($callback) {
            return self::encode($callback());
        });

        return response($payload, 200, [
            'Content-Type' => 'application/json',
            'Cache-Control' => 'public, max-age=60, stale-while-revalidate=600',
        ]);
    }

    public static function flush(): void
    {
        self::ensureDirectories();
        $store = self::store();
        $store->forever('public:version', self::version() + 1);
    }

    private static function store()
    {
        return Cache::store('file');
    }

    private static function version(): int
    {
        return (int) self::store()->get('public:version', 1);
    }

    private static function versionedKey(string $key): string
    {
        return 'public:v'.self::version().':'.$key;
    }

    private static function encode(mixed $value): string
    {
        if ($value instanceof JsonResponse) {
            return $value->getContent() ?: 'null';
        }

        return response()->json($value)->getContent() ?: 'null';
    }

    private static function ensureDirectories(): void
    {
        foreach ([
            storage_path('framework/cache/data'),
            storage_path('framework/cache/locks'),
        ] as $directory) {
            if (! is_dir($directory)) {
                mkdir($directory, 0775, true);
            }
        }
    }
}
