<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Chapter;
use App\Models\ChatRecord;
use App\Models\GkQuestion;
use App\Models\Question;
use App\Support\PublicCache;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ChatTutorController extends Controller
{
    public function next(Request $request)
    {
        $topic = strtolower(trim((string) $request->query('topic', 'mixed')));
        if (! in_array($topic, ['mixed', 'gk', 'class'], true)) {
            $topic = 'mixed';
        }

        $exclude = collect(explode(',', (string) $request->query('exclude', '')))
            ->map(fn ($id) => trim($id))
            ->filter()
            ->take(40)
            ->all();

        $pool = $this->pool($topic)
            ->reject(fn ($item) => in_array($item['id'], $exclude, true))
            ->values();

        if ($pool->isEmpty()) {
            $pool = $this->pool($topic)->values();
        }

        if ($pool->isEmpty()) {
            return response()->json([
                'message' => 'હજુ પ્રશ્નો ઉમેર્યા નથી. Admin માં GK અથવા Class questions ઉમેરો.',
            ], 404);
        }

        $item = $pool->random();
        unset($item['answer'], $item['accept']);

        return $item;
    }

    public function check(Request $request)
    {
        $data = $request->validate([
            'id' => ['required', 'string', 'max:40'],
            'answer' => ['required', 'string', 'max:500'],
        ]);

        $item = $this->find($data['id']);
        if (! $item) {
            return response()->json(['message' => 'આ પ્રશ્ન મળ્યો નથી. નવો પ્રશ્ન પૂછો.'], 404);
        }

        $given = $this->normalize($data['answer']);
        $correct = $this->isCorrect($given, $item);

        return [
            'correct' => $correct,
            'answer' => $item['answer'],
            'reply' => $correct
                ? 'શાબાશ! સાચો જવાબ છે: '.$item['answer']
                : 'સાચો જવાબ છે: '.$item['answer'],
        ];
    }

    public function ask(Request $request)
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:400'],
        ]);

        $message = trim($data['message']);
        $needle = $this->normalize($message);

        if ($needle === '') {
            return ['reply' => 'પ્રશ્ન લખો, પછી હું જવાબ આપીશ.'];
        }

        if (preg_match('/quiz|પ્રશ્ન|પૂછો|practice|અભ્યાસ/u', $message)) {
            return [
                'reply' => 'ચાલો, હું તમને પ્રશ્ન પૂછું છું.',
                'start_quiz' => true,
            ];
        }

        $best = null;
        $bestScore = 0;

        foreach ($this->pool('mixed') as $item) {
            $score = $this->similarity($needle, $this->normalize($item['prompt']));
            if ($score > $bestScore) {
                $bestScore = $score;
                $best = $item;
            }
        }

        foreach ($this->chapterSnippets() as $chapter) {
            $hay = $this->normalize(($chapter['title'] ?? '').' '.Str::limit((string) ($chapter['body'] ?? ''), 280, ''));
            $score = $this->similarity($needle, $hay);
            if ($score > $bestScore) {
                $bestScore = $score;
                $best = [
                    'prompt' => $chapter['title'],
                    'answer' => Str::limit(trim((string) ($chapter['body'] ?? '')), 280),
                    'source' => 'chapter',
                ];
            }
        }

        if (! $best || $bestScore < 0.34) {
            return [
                'reply' => 'આ પ્રશ્ન માટે સીધો જવાબ મળ્યો નથી. “પ્રશ્ન પૂછો” લખો, અથવા GK જેવો પ્રશ્ન પૂછો.',
                'matched' => false,
            ];
        }

        $lead = ($best['source'] ?? '') === 'chapter'
            ? 'આ વિશે: '
            : 'જવાબ: ';

        return [
            'matched' => true,
            'reply' => $lead.$best['answer'],
            'prompt' => $best['prompt'],
        ];
    }

    public function recordsForMobile(Request $request)
    {
        $mobile = $this->normalizeMobile((string) $request->query('mobile', ''));
        if (! $mobile) {
            return response()->json(['message' => 'સાચો મોબાઇલ નંબર લખો.'], 422);
        }

        $rows = ChatRecord::query()
            ->where('mobile', $mobile)
            ->orderByDesc('id')
            ->limit(20)
            ->get(['id', 'query', 'score', 'asked', 'created_at']);

        return [
            'mobile' => $mobile,
            'records' => $rows,
        ];
    }

    public function storeRecord(Request $request)
    {
        $data = $request->validate([
            'mobile' => ['required', 'string', 'max:20'],
            'query' => ['required', 'string', 'max:1000'],
            'answers' => ['nullable', 'array', 'max:10'],
            'answers.*.prompt' => ['nullable', 'string', 'max:500'],
            'answers.*.given' => ['nullable', 'string', 'max:500'],
            'answers.*.correct' => ['nullable', 'boolean'],
            'answers.*.answer' => ['nullable', 'string', 'max:500'],
        ]);

        $mobile = $this->normalizeMobile($data['mobile']);
        if (! $mobile) {
            return response()->json(['message' => 'સાચો 10 અંકનો મોબાઇલ નંબર લખો.'], 422);
        }

        $answers = collect($data['answers'] ?? [])->map(fn ($row) => [
            'prompt' => trim((string) ($row['prompt'] ?? '')),
            'given' => trim((string) ($row['given'] ?? '')),
            'correct' => (bool) ($row['correct'] ?? false),
            'answer' => trim((string) ($row['answer'] ?? '')),
        ])->values()->all();

        $record = ChatRecord::query()->create([
            'mobile' => $mobile,
            'query' => trim($data['query']),
            'answers' => $answers,
            'score' => collect($answers)->where('correct', true)->count(),
            'asked' => count($answers),
        ]);

        $previous = ChatRecord::query()
            ->where('mobile', $mobile)
            ->where('id', '!=', $record->id)
            ->orderByDesc('id')
            ->limit(10)
            ->get(['id', 'query', 'score', 'asked', 'created_at']);

        return [
            'ok' => true,
            'record' => $record,
            'previous' => $previous,
            'reply' => 'તમારો રેકોર્ડ સેવ થઈ ગયો છે.',
        ];
    }

    public function adminIndex(Request $request)
    {
        $query = ChatRecord::query()->orderByDesc('id');
        $mobile = $this->normalizeMobile((string) $request->query('mobile', ''));
        if ($mobile) {
            $query->where('mobile', $mobile);
        }
        $search = trim((string) $request->query('q', ''));
        if ($search !== '') {
            $query->where(function ($inner) use ($search) {
                $inner->where('mobile', 'like', '%'.$search.'%')
                    ->orWhere('query', 'like', '%'.$search.'%');
            });
        }

        return $query->limit(300)->get();
    }

    public function adminDestroy(int $id)
    {
        ChatRecord::query()->findOrFail($id)->delete();

        return response()->noContent();
    }

    private function normalizeMobile(string $raw): ?string
    {
        $digits = preg_replace('/\D+/', '', $raw) ?? '';
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            $digits = substr($digits, 2);
        }
        if (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }
        if (! preg_match('/^[6-9]\d{9}$/', $digits)) {
            return null;
        }

        return $digits;
    }

    private function chapterSnippets(): array
    {
        return PublicCache::remember('chat-chapters', function () {
            return Chapter::query()
                ->orderBy('id')
                ->limit(80)
                ->get(['title', 'body'])
                ->map(fn (Chapter $chapter) => [
                    'title' => $chapter->title,
                    'body' => $chapter->body,
                ])
                ->all();
        });
    }

    private function pool(string $topic)
    {
        $rows = PublicCache::remember('chat-pool:'.$topic, fn () => $this->buildPool($topic)->all());

        return collect($rows);
    }

    private function buildPool(string $topic)
    {
        $items = collect();

        if ($topic !== 'class') {
            foreach (GkQuestion::query()->orderBy('sort_order')->orderBy('id')->get() as $row) {
                $options = $this->optionList($row->options);
                $items->push([
                    'id' => 'gk:'.$row->id,
                    'topic' => 'gk',
                    'source' => 'gk',
                    'hint' => trim(($row->category ?: 'GK').' · '.($row->section === 'competitive' ? 'Competitive' : 'General Knowledge')),
                    'prompt' => (string) $row->question,
                    'options' => $options,
                    'answer' => (string) $row->answer,
                    'accept' => $this->acceptList((string) $row->answer, $options),
                ]);
            }
        }

        if ($topic !== 'gk') {
            foreach (Question::query()->with('chapter:id,title')->orderBy('sort_order')->orderBy('id')->get() as $row) {
                if ($row->type === 'match') {
                    continue;
                }
                $options = $this->optionList($row->options);
                $items->push([
                    'id' => 'class:'.$row->id,
                    'topic' => 'class',
                    'source' => 'class',
                    'hint' => $row->chapter?->title ? 'Class · '.$row->chapter->title : 'Class practice',
                    'prompt' => (string) $row->prompt,
                    'options' => $options,
                    'answer' => (string) $row->answer,
                    'accept' => $this->acceptList((string) $row->answer, $options),
                ]);
            }
        }

        return $items->filter(fn ($item) => trim($item['prompt']) !== '' && trim($item['answer']) !== '')->values();
    }

    private function find(string $id): ?array
    {
        return $this->pool('mixed')->firstWhere('id', $id);
    }

    private function optionList(mixed $options): array
    {
        if (! is_array($options)) {
            return [];
        }

        return collect($options)
            ->map(function ($option) {
                if (is_array($option)) {
                    return trim((string) ($option['text'] ?? $option['label'] ?? $option['left'] ?? ''));
                }

                return trim((string) $option);
            })
            ->filter()
            ->values()
            ->all();
    }

    private function acceptList(string $answer, array $options): array
    {
        $accept = [$answer];
        foreach ($options as $index => $option) {
            if ($this->normalize($option) === $this->normalize($answer)) {
                $accept[] = (string) ($index + 1);
                $accept[] = chr(65 + $index);
                $accept[] = $option;
            }
        }

        $norm = $this->normalize($answer);
        if (in_array($norm, ['true', 'ખરું', 'ખરુ', 'સાચું', 'સાચુ', 'હા', 'yes'], true)) {
            array_push($accept, 'true', 'ખરું', 'સાચું', 'હા', 'yes', '1');
        }
        if (in_array($norm, ['false', 'ખોટું', 'ખોટુ', 'ના', 'no'], true)) {
            array_push($accept, 'false', 'ખોટું', 'ના', 'no', '0');
        }

        return array_values(array_unique($accept));
    }

    private function isCorrect(string $given, array $item): bool
    {
        if ($given === '') {
            return false;
        }

        foreach ($item['accept'] as $candidate) {
            $want = $this->normalize((string) $candidate);
            if ($want !== '' && ($given === $want || str_contains($given, $want) || str_contains($want, $given))) {
                if (mb_strlen($given) >= 1 && (mb_strlen($want) <= 2 || mb_strlen($given) >= 2 || $given === $want)) {
                    if (mb_strlen($want) <= 2 && $given !== $want) {
                        continue;
                    }

                    return true;
                }
            }
        }

        return false;
    }

    private function normalize(string $value): string
    {
        $value = mb_strtolower(trim($value));
        $value = str_replace(['?', '؟', '।', '.', ',', '!', ':', ';', '"', "'"], '', $value);
        $value = preg_replace('/\s+/u', ' ', $value) ?? $value;

        return trim($value);
    }

    private function similarity(string $needle, string $haystack): float
    {
        if ($needle === '' || $haystack === '') {
            return 0;
        }
        if (str_contains($haystack, $needle) || str_contains($needle, $haystack)) {
            return 0.92;
        }

        $words = array_values(array_filter(explode(' ', $needle), fn ($word) => mb_strlen($word) > 1));
        if (! $words) {
            return 0;
        }
        $hits = 0;
        foreach ($words as $word) {
            if (str_contains($haystack, $word)) {
                $hits++;
            }
        }

        return $hits / count($words);
    }
}
