<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ParticipantRegistrationController extends Controller
{
    public function destroy(Request $request, int $id): JsonResponse
    {
        $registration = Registration::with('session')
            ->findOrFail($id);

        if ((int) $registration->user_id !== (int) $request->user()->id) {
            return response()->json([
                'Message' => 'Forbidden access',
            ], 403);
        }

        if ($registration->status !== 'registered') {
            return response()->json([
                'message' => 'Only registered tickets can be cancelled',
            ], 422);
        }

        if (now()->greaterThanOrEqualTo($registration->session->start_time)) {
            return response()->json([
                'message' => 'Registration can only be cancelled before session starts',
            ], 422);
        }

        $registration->update([
            'status' => 'cancelled',
        ]);

        return response()->json([
            'message' => 'Registration cancelled successfully',
            'data' => $registration->fresh(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $registrations = Registration::query()
            ->where('user_id', $request->user()->id)
            ->with(['session.event'])
            ->orderByDesc('created_at')
            ->get();

        $grouped = $registrations
            ->groupBy(fn ($registration) => $registration->session->event->id)
            ->map(function ($items) {
                $event = $items->first()->session->event;

                return [
                    'event' => $event,
                    'registrations' => $items->map(function ($registration) {
                        return [
                            'id' => $registration->id,
                            'ticket_code' => $registration->ticket_code,
                            'status' => $registration->status,
                            'created_at' => $registration->created_at,
                            'session' => $registration->session,
                        ];
                    })->values(),
                ];
            })
            ->values();

        return response()->json([
            'data' => $grouped,
        ]);
    }
}
