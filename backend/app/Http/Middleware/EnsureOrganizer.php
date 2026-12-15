<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizer
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->role !== 'organizer') {
            return response()->json([
                'Message' => 'Forbidden Access',
            ], 403);
        }

        return $next($request);
    }
}
