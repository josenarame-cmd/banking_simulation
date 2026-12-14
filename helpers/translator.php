<?php
// helpers/translator.php
require_once __DIR__.'/../helpers/language.php';

/**
 * Load the translation array for the given language.
 * Falls back to English if the file does not exist.
 */
function load_translations(string $lang): array {
    $file = __DIR__ . "/../resources/lang/{$lang}.php";
    if (file_exists($file)) {
        return include $file; // returns associative array
    }
    // fallback to English
    return include __DIR__ . "/../resources/lang/en.php";
}

/** @var array $TRANSLATIONS */
$TRANSLATIONS = load_translations(get_user_language());

/**
 * Translate a dotted key using the loaded translations.
 * Supports simple placeholder replacement using :placeholder syntax.
 */
function __ (string $key, array $params = []): string {
    global $TRANSLATIONS;
    $parts = explode('.', $key);
    $text = $TRANSLATIONS;
    foreach ($parts as $p) {
        if (is_array($text) && array_key_exists($p, $text)) {
            $text = $text[$p];
        } else {
            // key not found – return the key itself for debugging
            return $key;
        }
    }
    // Replace placeholders like :name
    foreach ($params as $k => $v) {
        $text = str_replace(":$k", $v, $text);
    }
    return $text;
}
?>