<?php
/**
 * Plugin Name: ヴェルナの入り江
 * Description: /games/verna-inlet/ で3D探索ゲームを配信します。
 * Version: 2.1.0
 */
defined('ABSPATH') || exit;
add_action('template_redirect', static function () {
    $route = wp_parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if (untrailingslashit($route) !== '/games/verna-inlet') {
        return;
    }
    if ($route !== '/games/verna-inlet/') {
        wp_safe_redirect(home_url('/games/verna-inlet/'), 301);
        exit;
    }
    $html = file_get_contents(__DIR__ . '/public/index.html');
    if ($html === false) {
        status_header(503);
        exit;
    }
    status_header(200);
    header('Content-Type: text/html; charset=UTF-8');
    $assets = esc_url(plugins_url('public/', __FILE__));
    echo str_replace('<head>', '<head><base href="' . $assets . '">', $html);
    exit;
}, 0);

