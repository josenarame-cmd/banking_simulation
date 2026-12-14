<?php
// change-language.php – sets the selected language in the session and redirects back.
require_once __DIR__.'/config/session.php';

if (isset($_GET['lang'])) {
    set_user_language($_GET['lang']);
    // Redirect back to the page the user came from, or to home if unknown.
    $ref = $_SERVER['HTTP_REFERER'] ?? '/index.php';
    header("Location: $ref");
    exit;
}
// If no language supplied, just go home.
header('Location: /index.php');
?>