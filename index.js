const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;
const SECRET_KEY = "smartattend_secret_key";

app.use(bodyParser.json());

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'your_password',
    database: 'smartattend'
});

db.connect(err => {
    if (err) throw err;
    console.log("✅ MySQL Connected...");
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    db.query("SELECT * FROM users WHERE username = ?", [username], async (err, results) => {
        if (err) return res.status(500).send(err);
        if (results.length === 0) return res.status(401).send("User not found");

        const user = results[0];
        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) return res.status(401).send("Invalid credentials");

        const token = jwt.sign({ id: user.user_id, role: user.role }, SECRET_KEY, { expiresIn: '1h' });
        res.json({ token });
    });
});

app.get('/api/students', (req, res) => {
    db.query("SELECT * FROM students", (err, results) => {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});

app.post('/api/students', (req, res) => {
    const { name, class } = req.body;
    db.query("INSERT INTO students (name, class) VALUES (?, ?)", [name, class], (err, result) => {
        if (err) return res.status(500).send(err);
        res.json({ message: "Student added", id: result.insertId });
    });
});

app.post('/api/attendance', (req, res) => {
    const { student_id, class_id, date, status } = req.body;
    db.query("INSERT INTO attendance (student_id, class_id, date, status) VALUES (?, ?, ?, ?)",
        [student_id, class_id, date, status], (err, result) => {
            if (err) return res.status(500).send(err);
            res.json({ message: "Attendance recorded", id: result.insertId });
        });
});

app.get('/api/attendance/:class_id', (req, res) => {
    const { class_id } = req.params;
    db.query("SELECT * FROM attendance WHERE class_id = ?", [class_id], (err, results) => {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
