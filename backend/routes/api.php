<?php

use App\Http\Controllers\Api\ChatTutorController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\LearnerAuthController;
use App\Http\Controllers\Api\LearnerAdminController;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Controllers\Api\CatalogBulkImportController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\ChapterController;
use App\Http\Controllers\Api\GradeController;
use App\Http\Controllers\Api\PublicContentController;
use App\Http\Controllers\Api\QuestionController;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\SubjectController;
use App\Http\Controllers\Api\TtsController;
use App\Http\Controllers\Api\UploadChunkController;
use App\Http\Controllers\Api\Worksheet2Controller;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::get('/learner/cities', [LearnerAuthController::class, 'cities']);
Route::post('/learner/register', [LearnerAuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/learner/login', [LearnerAuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/learner/me', [LearnerAuthController::class, 'me']);
    Route::post('/learner/logout', [LearnerAuthController::class, 'logout']);
    Route::get('/classes', [PublicContentController::class, 'classes']);
    Route::get('/audio', [PublicContentController::class, 'audio']);
    Route::get('/worksheets', [PublicContentController::class, 'worksheets']);
    Route::get('/worksheet2/meta', [Worksheet2Controller::class, 'meta']);
    Route::get('/worksheet2', [Worksheet2Controller::class, 'index']);
    Route::get('/worksheet2/{id}', [Worksheet2Controller::class, 'show'])->whereNumber('id');
    Route::post('/worksheet2/{id}/submit', [Worksheet2Controller::class, 'submit'])
        ->whereNumber('id')
        ->middleware('throttle:30,1');
});

Route::get('/ebooks', [PublicContentController::class, 'ebooks']);
// Use distinct paths (avoid deploy/cache quirks with /ebooks/{id})
Route::get('/book/{id}', [PublicContentController::class, 'ebook'])->where('id', '[0-9]+');
Route::get('/book/{id}/pdf', [PublicContentController::class, 'ebookFile'])->where('id', '[0-9]+');
Route::get('/ebooks/{id}', [PublicContentController::class, 'ebook'])->where('id', '[0-9]+');
Route::get('/ebooks/{id}/file', [PublicContentController::class, 'ebookFile'])->where('id', '[0-9]+');
Route::get('/public-file/{path}', [PublicContentController::class, 'publicFile'])->where('path', '.*');
Route::get('/health', function () {
    return [
        'ok' => true,
        'worksheet2' => true,
        'commit' => getenv('RENDER_GIT_COMMIT') ?: getenv('GIT_COMMIT') ?: 'local',
    ];
});
Route::get('/gk', [PublicContentController::class, 'gk']);
Route::get('/spoken-english', [PublicContentController::class, 'spokenEnglish']);
Route::get('/phonics', [PublicContentController::class, 'phonics']);
Route::get('/tts', [TtsController::class, 'speak'])->middleware('throttle:120,1');
Route::get('/chat/next', [ChatTutorController::class, 'next'])->middleware('throttle:60,1');
Route::post('/chat/check', [ChatTutorController::class, 'check'])->middleware('throttle:60,1');
Route::post('/chat/ask', [ChatTutorController::class, 'ask'])->middleware('throttle:60,1');
Route::get('/chat/records', [ChatTutorController::class, 'recordsForMobile'])->middleware('throttle:30,1');
Route::post('/chat/records', [ChatTutorController::class, 'storeRecord'])->middleware('throttle:30,1');

Route::middleware(['auth:sanctum', EnsureAdmin::class])->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/admin/stats', [StatsController::class, 'index']);
    Route::get('/admin/chat-records', [ChatTutorController::class, 'adminIndex']);
    Route::get('/admin/users', [LearnerAdminController::class, 'index']);
    Route::delete('/admin/users/{id}', [LearnerAdminController::class, 'destroy'])->whereNumber('id');
    Route::delete('/admin/chat-records/{id}', [ChatTutorController::class, 'adminDestroy'])->whereNumber('id');

    Route::apiResource('admin/grades', GradeController::class);
    Route::apiResource('admin/subjects', SubjectController::class);
    Route::apiResource('admin/chapters', ChapterController::class);
    Route::apiResource('admin/questions', QuestionController::class);

    // Interactive Worksheet2 (Standard → Subject → practice) — dedicated routes
    Route::get('/admin/worksheet2', [Worksheet2Controller::class, 'adminIndex']);
    Route::get('/admin/worksheet2/attempts', [Worksheet2Controller::class, 'adminAttempts']);
    Route::get('/admin/worksheet2/attempts/{id}', [Worksheet2Controller::class, 'adminAttemptShow'])->whereNumber('id');
    Route::get('/admin/worksheet2/template.csv', [Worksheet2Controller::class, 'templateCsv']);
    Route::get('/admin/worksheet2/template.xlsx', [Worksheet2Controller::class, 'templateXlsx']);
    Route::post('/admin/worksheet2/import', [Worksheet2Controller::class, 'import']);
    Route::get('/admin/worksheet2/{id}', [Worksheet2Controller::class, 'adminShow'])->whereNumber('id');
    Route::post('/admin/worksheet2', [Worksheet2Controller::class, 'store']);
    Route::post('/admin/worksheet2/{id}', [Worksheet2Controller::class, 'update'])->whereNumber('id');
    Route::delete('/admin/worksheet2/{id}', [Worksheet2Controller::class, 'destroy'])->whereNumber('id');

    $bulkResources = ['audio', 'worksheets', 'gk', 'spoken-english', 'phonics'];

    // Preferred paths (never collide with /admin/{resource}/{id})
    Route::get('/admin/bulk/{resource}/template.xlsx', [CatalogBulkImportController::class, 'templateXlsx'])
        ->whereIn('resource', $bulkResources);
    Route::get('/admin/bulk/{resource}/template.csv', [CatalogBulkImportController::class, 'templateCsv'])
        ->whereIn('resource', $bulkResources);
    Route::post('/admin/bulk/{resource}/import', [CatalogBulkImportController::class, 'import'])
        ->whereIn('resource', $bulkResources);

    // Legacy paths — safe once {id} is numeric-only below
    Route::get('/admin/{resource}/import-template.xlsx', [CatalogBulkImportController::class, 'templateXlsx'])
        ->whereIn('resource', $bulkResources);
    Route::get('/admin/{resource}/import-template.csv', [CatalogBulkImportController::class, 'templateCsv'])
        ->whereIn('resource', $bulkResources);
    Route::post('/admin/{resource}/import', [CatalogBulkImportController::class, 'import'])
        ->whereIn('resource', $bulkResources);

    Route::get('/admin/upload-limits', function () {
        return [
            'upload_max_filesize' => ini_get('upload_max_filesize'),
            'post_max_size' => ini_get('post_max_size'),
            'chunk_upload' => true,
            'recommended_chunk_kb' => 2048,
        ];
    });

    Route::post('/admin/{resource}/upload-chunk', [UploadChunkController::class, 'store'])
        ->whereIn('resource', ['audio', 'ebooks', 'worksheets', 'spoken-english', 'phonics']);

    // Only real catalog sections — never swallow /admin/worksheet2 as "Unknown section"
    $catalogResources = ['audio', 'ebooks', 'worksheets', 'gk', 'spoken-english', 'phonics'];
    Route::get('/admin/{resource}', [CatalogController::class, 'index'])
        ->whereIn('resource', $catalogResources);
    Route::post('/admin/{resource}', [CatalogController::class, 'store'])
        ->whereIn('resource', $catalogResources);
    Route::post('/admin/{resource}/{id}', [CatalogController::class, 'update'])
        ->whereNumber('id')
        ->whereIn('resource', $catalogResources);
    Route::delete('/admin/{resource}/{id}', [CatalogController::class, 'destroy'])
        ->whereNumber('id')
        ->whereIn('resource', $catalogResources);
});
