<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AudioStory;
use App\Support\Catalog;
use App\Support\Media;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CatalogController extends Controller
{
    public function index(string $resource)
    {
        $config = Catalog::get($resource);

        return $config['model']::query()->orderBy('sort_order')->orderBy('id')->get();
    }

    public function store(Request $request, string $resource)
    {
        $config = Catalog::get($resource);
        $validated = $request->validate($this->rules($config));
        $this->assertAudioVocabulary($resource, $validated);
        $payload = $this->payload($request, $config, $validated);
        $payload = $this->ensureEbookCover($resource, $payload);

        return $config['model']::query()->create($payload);
    }

    public function update(Request $request, string $resource, int $id)
    {
        $config = Catalog::get($resource);
        $model = $config['model']::query()->findOrFail($id);
        $validated = $request->validate($this->rules($config));
        $this->assertAudioVocabulary($resource, $validated);
        $payload = $this->payload($request, $config, $validated, $model);
        $payload = $this->ensureEbookCover($resource, $payload, $model);
        $model->update($payload);

        return $model->fresh();
    }

    public function destroy(string $resource, int $id)
    {
        $config = Catalog::get($resource);
        $model = $config['model']::query()->findOrFail($id);

        foreach ($config['files'] as $meta) {
            Media::delete($model->{$meta['column']});
        }

        $model->delete();

        return response()->noContent();
    }

    private function assertAudioVocabulary(string $resource, array $validated): void
    {
        if ($resource !== 'audio') {
            return;
        }

        if (AudioStory::normalizeSection($validated['section'] ?? null) !== AudioStory::SECTION_VOCABULARY) {
            return;
        }

        $errors = [];
        if (trim((string) ($validated['title'] ?? '')) === '') {
            $errors['title'] = ['English spelling is required.'];
        }
        if (trim((string) ($validated['category'] ?? '')) === '') {
            $errors['category'] = ['Category is required.'];
        }
        if (trim((string) ($validated['meaning'] ?? '')) === '') {
            $errors['meaning'] = ['Gujarati meaning is required.'];
        }
        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    private function rules(array $config): array
    {
        $rules = $config['rules'];
        foreach ($config['files'] as $input => $meta) {
            $rules[$input] = $meta['rules'];
        }

        return $rules;
    }

    private function payload(Request $request, array $config, array $validated, $existing = null): array
    {
        $payload = collect($validated)->except(array_keys($config['files']))->all();
        $payload['sort_order'] = $payload['sort_order'] ?? 0;

        if ($request->boolean('options_present') || array_key_exists('options', $payload) || $request->has('options')) {
            $options = collect($request->input('options', $payload['options'] ?? []))
                ->map(fn ($option) => trim((string) $option))
                ->filter(fn ($option) => $option !== '')
                ->values()
                ->all();
            $payload['options'] = $options === [] ? null : $options;
        }

        foreach ($config['files'] as $input => $meta) {
            $uploadIdKey = $input.'_upload_id';
            $uploadTotalKey = $input.'_chunk_total';
            $uploadNameKey = $input.'_filename';

            if ($request->filled($uploadIdKey)) {
                $request->validate([
                    $uploadIdKey => ['required', 'string', 'max:80'],
                    $uploadTotalKey => ['required', 'integer', 'min:1', 'max:500'],
                    $uploadNameKey => ['required', 'string', 'max:255'],
                ]);

                if ($existing) {
                    Media::delete($existing->{$meta['column']});
                }

                $payload[$meta['column']] = Media::assembleChunks(
                    (string) $request->input($uploadIdKey),
                    (int) $request->input($uploadTotalKey),
                    $meta['folder'],
                    (string) $request->input($uploadNameKey),
                );
                continue;
            }

            if ($request->hasFile($input)) {
                if ($existing) {
                    Media::delete($existing->{$meta['column']});
                }
                $payload[$meta['column']] = Media::store($request->file($input), $meta['folder']);
            }
        }

        return $payload;
    }

    private function ensureEbookCover(string $resource, array $payload, $existing = null): array
    {
        if ($resource !== 'ebooks') {
            return $payload;
        }

        $title = trim((string) ($payload['title'] ?? $existing?->title ?? 'eBook'));
        $hasNewCover = ! empty($payload['cover_path']);
        $hasExistingCover = $existing && ! empty($existing->cover_path);

        if (! $hasNewCover && ! $hasExistingCover) {
            $payload['cover_path'] = Media::generateEbookCover($title);
        }

        return $payload;
    }
}
