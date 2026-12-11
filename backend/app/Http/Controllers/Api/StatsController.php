<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChatRecord;
use App\Models\AudioStory;
use App\Models\Ebook;
use App\Models\GkQuestion;
use App\Models\Grade;
use App\Models\PhonicsLesson;
use App\Models\Question;
use App\Models\SpokenEnglishLesson;
use App\Models\Subject;
use App\Models\Worksheet;
use App\Models\User;
use App\Models\Worksheet2Sheet;

class StatsController extends Controller
{
    public function index()
    {
        return response()->json([
            'grades' => Grade::query()->count(),
            'subjects' => Subject::query()->count(),
            'questions' => Question::query()->count(),
            'audio' => AudioStory::query()->count(),
            'ebooks' => Ebook::query()->count(),
            'worksheets' => Worksheet::query()->count(),
            'worksheet2' => Worksheet2Sheet::query()->count(),
            'gk' => GkQuestion::query()->count(),
            'spoken' => SpokenEnglishLesson::query()->count(),
            'phonics' => PhonicsLesson::query()->count(),
            'chat' => ChatRecord::query()->count(),
            'users' => User::query()->where('role', 'learner')->count(),
        ]);
    }
}
