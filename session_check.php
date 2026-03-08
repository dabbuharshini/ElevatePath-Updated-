<?php
session_start();
header('Content-Type: application/json');

if (isset($_SESSION['Username'])) {
    echo json_encode([
        "loggedIn" => true,
        "username" => $_SESSION['Username']
    ]);
} else {
    echo json_encode([
        "loggedIn" => false
    ]);
}
?>