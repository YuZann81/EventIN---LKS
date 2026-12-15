<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Registration;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrganizerEventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $events = $request->user()
            ->events()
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
            ->withCount('sessions')
            ->orderByDesc('created_at')
            ->paginate(10);

        return response()->json($events);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => [
                'required',
                'string',
                'max:255',
                'regex:/^[a-z0-9-]+$/',
                'unique:events,slug',
            ],
            'description' => ['nullable', 'string'],
            'city' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:start_date',
            ],
        ]);

        $event = Event::create([
            ...$data,
            'organizer_id' => $request->user()->id,
        ]);

        return response()->json([
            'message' => 'Event created successfully',
            'data' => $event,
        ], 201);
    }

    public function update(Request $request, string $slug): JsonResponse
    {
        $event = Event::where('slug', $slug)->firstOrFail();

        if (!$this->ownsEvent($request, $event)) {
            return $this->forbidden();
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                'regex:/^[a-z0-9-]+$/',
                Rule::unique('events', 'slug')->ignore($event->id),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'city' => ['sometimes', 'required', 'string', 'max:255'],
            'start_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'end_date' => ['sometimes', 'required', 'date_format:Y-m-d'],
        ]);

        $startDate = $data['start_date'] ?? $event->start_date->toDateString();
        $endDate = $data['end_date'] ?? $event->end_date->toDateString();

        if ($endDate < $startDate) {
            return response()->json([
                'message' => 'End date must be on or after start date',
                'errors' => [
                    'end_date' => [
                        'End date must be on or after start date',
                    ],
                ],
            ], 422);
        }

        $event->update($data);

        return response()->json([
            'message' => 'Event updated successfully',
            'data' => $event->fresh(),
        ]);
    }

    public function publish(Request $request, string $slug): JsonResponse
    {
        $event = Event::where('slug', $slug)->firstOrFail();

        if (!$this->ownsEvent($request, $event)) {
            return $this->forbidden();
        }

        if (!$event->sessions()->exists()) {
            return response()->json([
                'message' => 'An event needs at least one session to be published',
            ], 422);
        }

        $event->update([
            'is_published' => true,
        ]);

        return response()->json([
            'message' => 'Event published successfully',
            'data' => $event->fresh(),
        ]);
    }

    public function storeSession(Request $request, string $slug): JsonResponse
    {
        $event = Event::where('slug', $slug)->firstOrFail();

        if (!$this->ownsEvent($request, $event)) {
            return $this->forbidden();
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'speaker' => ['required', 'string', 'max:255'],
            'room' => ['required', 'string', 'max:255'],
            'start_time' => ['required', 'date'],
            'end_time' => ['required', 'date', 'after:start_time'],
            'quota' => ['required', 'integer', 'min:1'],
            'type' => ['required', Rule::in(['free', 'paid'])],
            'price' => [
                'nullable',
                'required_if:type,paid',
                'numeric',
                'min:0',
            ],
        ]);

        $startTime = Carbon::parse($data['start_time']);
        $endTime = Carbon::parse($data['end_time']);

        $eventStart = $event->start_date->copy()->startOfDay();
        $eventEnd = $event->end_date->copy()->endOfDay();

        $outsideEventDate =
            $startTime->lt($eventStart) ||
            $startTime->gt($eventEnd) ||
            $endTime->lt($eventStart) ||
            $endTime->gt($eventEnd);

        if ($outsideEventDate) {
            return response()->json([
                'message' => 'Session time must be inside the event date',
            ], 422);
        }

        $roomBooked = $event->sessions()
            ->where('room', $data['room'])
            ->where('start_time', '<', $endTime->toDateTimeString())
            ->where('end_time', '>', $startTime->toDateTimeString())
            ->exists();

        if ($roomBooked) {
            return response()->json([
                'message' => 'Room is already booked',
            ], 422);
        }

        $session = $event->sessions()->create([
            ...$data,
            'start_time' => $startTime->toDateTimeString(),
            'end_time' => $endTime->toDateTimeString(),
            'price' => $data['type'] === 'paid' ? $data['price'] : 0,
        ]);

        return response()->json([
            'message' => 'Session created successfully',
            'data' => $session,
        ], 201);
    }

    public function registrations(Request $request, string $slug): JsonResponse
    {
        $event = Event::where('slug', $slug)->firstOrFail();

        if (!$this->ownsEvent($request, $event)) {
            return $this->forbidden();
        }

        $filters = $request->validate([
            'status' => [
                'nullable',
                Rule::in(['registered', 'checked_in', 'cancelled']),
            ],
        ]);

        $query = Registration::query()
            ->whereHas('session', function ($query) use ($event) {
                $query->where('event_id', $event->id);
            })
            ->with([
                'user:id,name',
                'session:id,event_id,title,speaker,room,start_time,end_time,type,price',
            ])
            ->orderBy('created_at');

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $registrations = $query->get()->map(function ($registration) {
            return [
                'id' => $registration->id,
                'ticket_code' => $registration->ticket_code,
                'participant_name' => $registration->user->name,
                'session' => $registration->session,
                'status' => $registration->status,
                'created_at' => $registration->created_at,
            ];
        });

        return response()->json([
            'data' => $registrations,
        ]);
    }

    private function ownsEvent(Request $request, Event $event): bool
    {
        return (int) $event->organizer_id === (int) $request->user()->id;
    }

    private function forbidden(): JsonResponse
    {
        return response()->json([
            'Message' => 'Forbidden access',
        ], 403);
    }
}
