<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class LearnerAdminController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query()
            ->where('role', 'learner')
            ->orderByDesc('id');

        $search = trim((string) $request->query('q', ''));
        if ($search !== '') {
            $query->where(function ($inner) use ($search) {
                $inner->where('name', 'like', '%'.$search.'%')
                    ->orWhere('email', 'like', '%'.$search.'%')
                    ->orWhere('mobile', 'like', '%'.$search.'%')
                    ->orWhere('city', 'like', '%'.$search.'%');
            });
        }

        return $query->get(['id', 'name', 'email', 'mobile', 'city', 'created_at']);
    }

    public function destroy(int $id)
    {
        $user = User::query()->where('role', 'learner')->findOrFail($id);
        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'User deleted.']);
    }
}
