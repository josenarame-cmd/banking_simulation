<?php
session_start();

/**
 * Set the user language in the session.
 * Only allows whitelisted language codes.
 */
function set_user_language(string $lang): void {
    $allowed = ['en', 'es', 'fr', 'de']; // extend as needed
    if (in_array($lang, $allowed, true)) {
        $_SESSION['lang'] = $lang;
    }
}

/**
 * Get the currently selected language, defaults to English.
 */
function get_user_language(): string {
    return $_SESSION['lang'] ?? 'en';
}
?>