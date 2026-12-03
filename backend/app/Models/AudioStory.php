<?php

namespace App\Models;

use App\Support\Media;
use Illuminate\Database\Eloquent\Model;

class AudioStory extends Model
{
    public const SECTION_LEARNING = 'learning';

    public const SECTION_STORY = 'story';

    public const BOARD_EXTRA = 'extra';

    protected $guarded = ['id'];

    protected $appends = ['audio_url'];

    public function getAudioUrlAttribute(): ?string
    {
        return Media::url($this->audio_path);
    }

    public static function sections(): array
    {
        return [
            self::SECTION_LEARNING => 'Learning',
            self::SECTION_STORY => 'Story',
        ];
    }

    public static function sectionIds(): array
    {
        return array_keys(self::sections());
    }

    public static function normalizeSection(?string $raw): string
    {
        $value = strtolower(trim((string) $raw));
        $aliases = [
            'learning' => self::SECTION_LEARNING,
            'learn' => self::SECTION_LEARNING,
            'lesson' => self::SECTION_LEARNING,
            'education' => self::SECTION_LEARNING,
            'story' => self::SECTION_STORY,
            'stories' => self::SECTION_STORY,
            'katha' => self::SECTION_STORY,
        ];

        return $aliases[$value] ?? self::SECTION_STORY;
    }

    public static function boards(): array
    {
        return [
            'abcd' => 'ABCD',
            'swar' => 'સ્વર',
            'kakko' => 'ગુજરાતી કક્કો',
            'numbers' => '૧ થી ૧૦૦',
            'words' => 'સરળ શબ્દો',
            'kana' => 'કાના વાળા શબ્દો',
            'matra' => 'માત્રાવાળા શબ્દો',
            self::BOARD_EXTRA => 'Extra',
        ];
    }

    public static function boardIds(): array
    {
        return array_keys(self::boards());
    }

    public static function normalizeBoard(?string $raw): ?string
    {
        $value = strtolower(trim((string) $raw));
        if ($value === '') {
            return null;
        }

        $aliases = [
            'abc' => 'abcd',
            'alphabet' => 'abcd',
            'english' => 'abcd',
            'swar' => 'swar',
            'vowel' => 'swar',
            'vowels' => 'swar',
            'kakko' => 'kakko',
            'kakkko' => 'kakko',
            'vyanjan' => 'kakko',
            'number' => 'numbers',
            'numbers' => 'numbers',
            'ank' => 'numbers',
            'word' => 'words',
            'words' => 'words',
            'simple' => 'words',
            'kana' => 'kana',
            'matra' => 'matra',
            'extra' => self::BOARD_EXTRA,
        ];

        return $aliases[$value] ?? (in_array($value, self::boardIds(), true) ? $value : null);
    }

    protected static function booted(): void
    {
        static::saving(function (AudioStory $story) {
            if (self::normalizeSection($story->section) !== self::SECTION_LEARNING) {
                $story->board = null;

                return;
            }

            $story->board = self::normalizeBoard($story->board) ?? self::BOARD_EXTRA;
        });
    }
}
