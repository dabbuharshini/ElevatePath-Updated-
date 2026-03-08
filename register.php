<?php
session_start();
require_once 'connect.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {

    $username = $_POST['username'];
    $email = $_POST['email'];
    $password = password_hash($_POST['password'], PASSWORD_DEFAULT);

    // Check if username or email already exists
    $checkSql = "SELECT * FROM users WHERE Username = ? OR Email = ?";
    $stmt = $conn->prepare($checkSql);
    $stmt->bind_param("ss", $username, $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $_SESSION['login_error'] = "Username or Email already exists.";
        header("Location: login.html");
        exit();
    }

    // Insert new user
    $insertSql = "INSERT INTO users (Username, Email, Password) VALUES (?, ?, ?)";
    $stmt = $conn->prepare($insertSql);
    $stmt->bind_param("sss", $username, $email, $password);

    if ($stmt->execute()) {
        header("Location: login.html?registered=1");
        exit();
    } else {
        $_SESSION['login_error'] = "Registration failed.";
        header("Location: login.html");
        exit();
    }
}
?>