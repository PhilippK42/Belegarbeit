<?php
header('Content-Type: application/json');

$endpoint = $_GET['endpoint'] ?? 'quizzes';
$url = "https://vogtserver.de:8888/api/" . $endpoint;

$username = 'mytest456@gmail.com';
$password = '123456';
$auth = base64_encode("$username:$password");

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

// Базовые заголовки/Grundlegende Überschriften
$headers = [
    "Authorization: Basic $auth",
    "Content-Type: application/json",
    "Accept: application/json"
];

// Если это POST, читаем тело запроса и добавляем его длину в заголовки/Wenn es sich um einen POST-Request handelt, lesen wir den Request-Body und fügen dessen Länge zu den Headern hinzu
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $input);
    $headers[] = 'Content-Length: ' . strlen($input);
}

curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, 0);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if (curl_errno($ch)) {
    echo json_encode(["status" => "error", "message" => curl_error($ch)]);
} else {
    http_response_code($httpCode);
    echo $response; 
}
curl_close($ch);
?>