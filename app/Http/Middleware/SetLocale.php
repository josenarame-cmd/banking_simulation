<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Support\Facades\App;
use Illuminate\Http\Request;

class SetLocale
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next)
    {
        // The language is stored in the session by the language switcher.
        $locale = $request->session()->get('lang', config('app.locale'));
        // Only allow supported locales to avoid errors.
        $allowed = ['en', 'es', 'fr', 'de'];
        if (in_array($locale, $allowed, true)) {
            App::setLocale($locale);
        }
        return $next($request);
    }
}
?>