<?php
session_start();
require_once 'connect.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {

    $username = $_POST['username'];
    $password = $_POST['password'];

    $sql = "SELECT * FROM users WHERE Username = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 1) {

        $user = $result->fetch_assoc();

        if (password_verify($password, $user['Password'])) {

            $_SESSION['Username'] = $user['Username'];
            $_SESSION['User_id'] = $user['ID'];

            header("Location: index.html");
            exit();
        } else {
            echo "Wrong password";
        }

    } else {
        echo "User not found";
    }
}
?>