<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\GujaratCities;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class LearnerAuthController extends Controller
{
    public function cities()
    {
        return response()->json(['cities' => GujaratCities::all()]);
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'mobile' => ['required', 'string', 'regex:/^[6-9][0-9]{9}$/', 'unique:users,mobile'],
            'city' => ['required', 'string', Rule::in(GujaratCities::all())],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'mobile.regex' => 'Enter a valid 10-digit mobile number.',
            'city.in' => 'Select a city from Gujarat.',
            'password.confirmed' => 'Password confirmation does not match.',
        ]);

        $user = User::query()->create([
            'name' => trim($data['name']),
            'email' => strtolower(trim($data['email'])),
            'mobile' => $data['mobile'],
            'city' => $data['city'],
            'password' => $data['password'],
            'role' => 'learner',
        ]);

        return response()->json([
            'message' => 'Account created. Please log in.',
            'user' => $user->only(['id', 'name', 'email', 'mobile', 'city']),
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $user = User::query()->where('email', strtolower(trim($data['email'])))->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Invalid email or password.'],
            ]);
        }

        $remember = $request->boolean('remember');
        $expiresAt = now()->addDay();

        $user->tokens()->where('name', 'learner')->delete();
        $token = $user->createToken('learner', ['learner'], $expiresAt);

        return response()->json([
            'token' => $token->plainTextToken,
            'remember' => $remember,
            'expires_at' => $expiresAt->toIso8601String(),
            'expires_in' => 86400,
            'user' => $user->only(['id', 'name', 'email', 'mobile', 'city', 'role']),
        ]);
    }

    public function me(Request $request)
    {
        return response()->json($request->user()->only(['id', 'name', 'email', 'mobile', 'city', 'role']));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out.']);
    }
}
