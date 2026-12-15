<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Registration;
use App\Models\Session;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ParticipantEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'city' => ['nullable', 'string', 'max:255'],
            'search' => ['nullable', 'string', 'max:255'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $today = now()->toDateString();

        $events = Event::query()
            ->where('is_published', true)
            ->when($filters['city'] ?? null, function ($query, $city) {
                $query->where('city', 'like', "%{$city}%");
            })
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%");
                });
            })
            ->orderByRaw(
                'CASE WHEN start_date >= ? THEN 0 ELSE 1 END',
                [$today]
            )
            ->orderByRaw(
                'CASE WHEN start_date >= ? THEN start_date END ASC',
                [$today]
            )
            ->orderByRaw(
                'CASE WHEN start_date < ? THEN start_date END DESC',
                [$today]
            )
            ->paginate(6)
            ->withQueryString();

        return response()->json($events);
    }

    public function show(string $slug): JsonResponse
    {
        $event = Event::query()
            ->where('slug', $slug)
            ->where('is_published', true)
            ->with([
                'sessions' => function ($query) {
                    $query->withCount([
                        'registrations as occupied_quota' => function ($query) {
                            $query->whereIn('status', [
                                'registered',
                                'checked_in',
                            ]);
                        },
                    ])->orderBy('start_time');
                },
            ])
            ->firstOrFail();

        $event->sessions->each(function ($session) {
            $session->remaining_quota = max(
                0,
                $session->quota - $session->occupied_quota
            );

            $session->makeHidden('occupied_quota');
        });

        return response()->json([
            'data' => $event,
        ]);
    }

    public function register(Request $request, int $id): JsonResponse
    {
        return DB::transaction(function () use ($request, $id) {
            User::query()
                ->whereKey($request->user()->id)
                ->lockForUpdate()
                ->firstOrFail();

            $session = Session::query()
                ->with('event')
                ->lockForUpdate()
                ->findOrFail($id);

            if (!$session->event->is_published) {
                return response()->json([
                    'message' => 'Event is not published',
                ], 404);
            }

            $existing = Registration::query()
                ->where('user_id', $request->user()->id)
                ->where('session_id', $session->id)
                ->lockForUpdate()
                ->first();

            if ($existing && $existing->status !== 'cancelled') {
                return response()->json([
                    'message' => 'Already registered for this session',
                ], 422);
            }

            $occupiedQuota = Registration::query()
                ->where('session_id', $session->id)
                ->whereIn('status', ['registered', 'checked_in'])
                ->count();

            if ($occupiedQuota >= $session->quota) {
                return response()->json([
                    'message' => 'Session quota is full',
                ], 422);
            }

            $hasOverlap = Registration::query()
                ->where('user_id', $request->user()->id)
                ->where('status', 'registered')
                ->whereHas('session', function ($query) use ($session) {
                    $query->where('id', '!=', $session->id)
                        ->where('start_time', '<', $session->end_time)
                        ->where('end_time', '>', $session->start_time);
                })
                ->exists();

            if ($hasOverlap) {
                return response()->json([
                    'message' => 'Another registered session overlaps in time',
                ], 422);
            }

            do {
                $ticketCode = 'EVN-' . Str::upper(Str::random(6));
            } while (
                Registration::where('ticket_code', $ticketCode)->exists()
            );

            if ($existing) {
                $existing->update([
                    'ticket_code' => $ticketCode,
                    'status' => 'registered',
                ]);

                $registration = $existing->fresh();
            } else {
                $registration = Registration::create([
                    'user_id' => $request->user()->id,
                    'session_id' => $session->id,
                    'ticket_code' => $ticketCode,
                    'status' => 'registered',
                ]);
            }

            return response()->json([
                'message' => 'Registration successful',
                'data' => $registration,
            ], 201);
        });
    }
}
