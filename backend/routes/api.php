<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\OrganizerEventController;
use App\Http\Controllers\Api\V1\CheckInController;
use App\Http\Controllers\Api\V1\ParticipantEventController;
use App\Http\Controllers\Api\V1\ParticipantRegistrationController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public authentication
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });

    // Authenticated endpoints
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Organizer-only endpoints
        Route::middleware('organizer')->group(function () {
            Route::get('/organizer/events', [OrganizerEventController::class, 'index']);
            Route::post('/events', [OrganizerEventController::class, 'store']);
            Route::put('/events/{slug}', [OrganizerEventController::class, 'update']);
            Route::post('/events/{slug}/publish', [OrganizerEventController::class, 'publish']);

            Route::post('/events/{slug}/sessions', [OrganizerEventController::class, 'storeSession']);

            Route::get('/events/{slug}/registrations', [OrganizerEventController::class, 'registrations']);

            Route::post('/check-in', [CheckInController::class, 'store']);
        });

        // Participant-only endpoints
        Route::middleware('participant')->group(function () {
            Route::get('/events', [ParticipantEventController::class, 'index']);
            Route::get('/events/{slug}', [ParticipantEventController::class, 'show']);

            Route::post('/sessions/{id}/register', [
                ParticipantEventController::class,
                'register',
            ]);

            Route::delete('/registrations/{id}', [
                ParticipantRegistrationController::class,
                'destroy',
            ]);

            Route::get('/me/registrations', [
                ParticipantRegistrationController::class,
                'index',
            ]);
        });
    });
});
