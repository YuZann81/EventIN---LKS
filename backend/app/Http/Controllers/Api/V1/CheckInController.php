<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Registration;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckInController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ticket_code' => ['required', 'string', 'max:100'],
        ]);

        $registration = Registration::with(['session.event'])
            ->where('ticket_code', $data['ticket_code'])
            ->first();

        if (!$registration) {
            return response()->json([
                'message' => 'Ticket not found',
            ], 404);
        }

        $event = $registration->session->event;

        if ((int) $event->organizer_id !== (int) $request->user()->id) {
            return response()->json([
                'Message' => 'Forbidden access',
            ], 403);
        }

        if ($registration->status === 'checked_in') {
            return response()->json([
                'message' => 'Ticket already checked in',
            ], 422);
        }

        if ($registration->status === 'cancelled') {
            return response()->json([
                'message' => 'Cancelled ticket cannot be checked in',
            ], 422);
        }

        $registration->update([
            'status' => 'checked_in',
        ]);

        return response()->json([
            'message' => 'Check-in successful',
            'data' => $registration->fresh(),
        ]);
    }
}
