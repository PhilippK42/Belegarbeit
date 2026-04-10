<?php
header('Content-Type: application/json');

$db = new PDO('sqlite:scores.db');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$db->exec("CREATE TABLE IF NOT EXISTS highscores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    score INTEGER NOT NULL,
    date TEXT NOT NULL
)");

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (isset($input['category']) && isset($input['score'])) {
        $stmt = $db->prepare("INSERT INTO highscores (category, score, date) VALUES (:cat, :score, datetime('now'))");
        $stmt->execute([':cat' => $input['category'], ':score' => $input['score']]);
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error"]);
    }
} else if ($method === 'GET') {
    $category = $_GET['category'] ?? '';
    if ($category) {
        $stmt = $db->prepare("SELECT MAX(score) as max_score FROM highscores WHERE category = :cat");
        $stmt->execute([':cat' => $category]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $maxScore = $result['max_score'] !== null ? $result['max_score'] : 0;
        echo json_encode(["category" => $category, "highscore" => $maxScore]);
    } else {
        echo json_encode(["status" => "error"]);
    }
}
?>