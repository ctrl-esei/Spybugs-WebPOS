<?php

date_default_timezone_set('Asia/Manila');

$host     = "mysql.spybugs.dreamhosters.com";
$dbname   = "spybugs_pos";
$username = "ctrl_esei";
$password = "Jherssle@2025!";

try {
    $dsn = "mysql:host=$host;dbname=$dbname;charset=utf8mb4";

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4"
    ];

    $pdo = new PDO($dsn, $username, $password, $options);
    $pdo->exec("SET time_zone = '+08:00'");

} catch (PDOException $e) {
    header('Content-Type: application/json; charset=utf-8');
    http_response_code(500);
    echo json_encode([
        "status"  => "error",
        "message" => "Database connection failed. Please contact admin."
    ]);
    exit;
}
