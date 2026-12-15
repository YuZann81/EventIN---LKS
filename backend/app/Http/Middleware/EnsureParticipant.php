<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureParticipant
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->role !== 'participant') {
            return response()->json([
                'Message' => 'Forbidden access',
            ], 403);
        }

        return $next($request);
    }
}
