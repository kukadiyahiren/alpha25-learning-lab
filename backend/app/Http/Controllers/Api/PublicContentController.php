<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AudioStory;
use App\Models\Ebook;
use App\Models\GkQuestion;
use App\Models\Grade;
use App\Models\PhonicsLesson;
use App\Models\SpokenEnglishLesson;
use App\Models\Worksheet;
use App\Support\PublicCache;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PublicContentController extends Controller
{
    public function classes()
    {
        return PublicCache::json('classes', function () {
            return Grade::query()
                ->with(['subjects.chapters.questions'])
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();
        });
    }

    public function audio()
    {
        return PublicCache::json('audio', function () {
            $items = AudioStory::query()->orderBy('sort_order')->orderBy('id')->get();

            $sections = [];
            foreach (AudioStory::sections() as $id => $label) {
                $sections[] = [
                    'id' => $id,
                    'label' => $label,
                    'items' => $items
                        ->filter(fn ($item) => AudioStory::normalizeSection($item->section) === $id)
                        ->values(),
                ];
            }

            return ['sections' => $sections];
        });
    }

    public function ebooks()
    {
        return PublicCache::json('ebooks', function () {
            return Ebook::query()->orderBy('sort_order')->orderBy('id')->get();
        });
    }

    public function ebook(int $id)
    {
        return PublicCache::json('ebook:'.$id, function () use ($id) {
            return Ebook::query()->findOrFail($id);
        });
    }

    public function ebookFile(int $id): StreamedResponse
    {
        $ebook = Ebook::query()->findOrFail($id);
        abort_unless($ebook->file_path && Storage::disk('public')->exists($ebook->file_path), 404);

        return $this->corsFileResponse($ebook->file_path);
    }

    public function publicFile(string $path): StreamedResponse
    {
        $path = ltrim(str_replace(['..', '\\'], '', $path), '/');
        abort_unless($path !== '' && Storage::disk('public')->exists($path), 404);

        return $this->corsFileResponse($path);
    }

    private function corsFileResponse(string $path): StreamedResponse
    {
        $mime = match (strtolower(pathinfo($path, PATHINFO_EXTENSION))) {
            'pdf' => 'application/pdf',
            'png' => 'image/png',
            'jpg', 'jpeg' => 'image/jpeg',
            'webp' => 'image/webp',
            default => 'application/octet-stream',
        };

        return Storage::disk('public')->response(
            $path,
            basename($path),
            [
                'Content-Type' => $mime,
                'Access-Control-Allow-Origin' => '*',
                'Access-Control-Allow-Methods' => 'GET, OPTIONS',
                'Access-Control-Expose-Headers' => 'Accept-Ranges, Content-Encoding, Content-Length, Content-Range',
                'Cache-Control' => 'public, max-age=86400',
            ]
        );
    }

    public function worksheets()
    {
        return PublicCache::json('worksheets', function () {
            return Worksheet::query()->orderBy('sort_order')->orderBy('id')->get();
        });
    }

    public function gk()
    {
        return PublicCache::json('gk', function () {
            $questions = GkQuestion::query()
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            $sections = [];
            foreach (GkQuestion::sections() as $id => $label) {
                $groups = $questions
                    ->filter(fn ($item) => GkQuestion::normalizeSection($item->section) === $id)
                    ->groupBy('category')
                    ->map(fn ($items, $category) => [
                        'category' => $category,
                        'questions' => $items->values(),
                    ])
                    ->values()
                    ->all();

                $sections[] = [
                    'id' => $id,
                    'label' => $label,
                    'groups' => $groups,
                ];
            }

            return ['sections' => $sections];
        });
    }

    public function spokenEnglish()
    {
        return PublicCache::json('spoken-english', function () {
            return SpokenEnglishLesson::query()->orderBy('sort_order')->orderBy('id')->get();
        });
    }

    public function phonics()
    {
        return PublicCache::json('phonics', function () {
            return PhonicsLesson::query()->orderBy('sort_order')->orderBy('id')->get();
        });
    }
}
