<?php
foreach (file(__DIR__ . '/.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
    if (str_starts_with(trim($line), '#')) continue;
    [$key, $val] = explode('=', $line, 2);
    define(trim($key), trim($val));
}

function supabase(string $method, string $table, array $body = [], array $params = []): array {
    $url = SUPABASE_URL . '/rest/v1/' . $table;
    if ($params) {
        $url .= '?' . http_build_query($params);
    }

    $headers = [
        'apikey: '               . SUPABASE_KEY,
        'Authorization: Bearer ' . SUPABASE_KEY,
        'Content-Type: application/json',
    ];
    if (in_array($method, ['POST', 'PATCH'])) {
        $headers[] = 'Prefer: return=representation';
    }

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_HTTPHEADER     => $headers,
    ]);
    if ($body && $method !== 'GET') {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    }

    $response = curl_exec($ch);
    $status   = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($status >= 400) {
        $err = json_decode($response, true);
        throw new Exception($err['message'] ?? "Supabase HTTP $status");
    }

    return json_decode($response, true) ?? [];
}
