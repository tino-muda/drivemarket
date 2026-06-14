const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(cors()); // Allows your index.html to talk to this server

// Initialize SQLite Database File
const db = new sqlite3.Database('./marketplace.db', (err) => {
    if (err) console.error(err.message);
    console.log('Connected to the marketplace.db SQLite database.');
});

// Create Database Tables when the server starts
db.serialize(() => {
    // 1. Create Admins Table
    db.run(`CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    )`);

    // 2. Create Cars Table
    db.run(`CREATE TABLE IF NOT EXISTS cars (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        make TEXT NOT NULL,
        model TEXT NOT NULL,
        type TEXT NOT NULL,
        price TEXT NOT NULL,
        year TEXT NOT NULL,
        phone TEXT NOT NULL,
        images TEXT NOT NULL -- Will store URLs separated by commas
    )`);
});

// ==================== API ENDPOINTS ====================

// 1. Get All Cars
app.get('/api/cars', (req, res) => {
    db.all(`SELECT * FROM cars`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        
        // Convert comma string back to an array for the frontend
        const customRows = rows.map(car => ({
            ...car,
            images: car.images.split(',')
        }));
        res.json(customRows);
    });
});

// 2. Add a New Car
app.post('/api/cars', (req, res) => {
    const { make, model, type, price, year, phone, images } = req.body;
    const imagesString = Array.isArray(images) ? images.join(',') : images;

    const sql = `INSERT INTO cars (make, model, type, price, year, phone, images) VALUES (?, ?, ?, ?, ?, ?, ?)`;
    db.run(sql, [make, model, type, price, year, phone, imagesString], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, message: "Car listed successfully!" });
    });
});

// 3. Delete a Car
app.delete('/api/cars/:id', (req, res) => {
    const id = req.params.id;
    db.run(`DELETE FROM cars WHERE id = ?`, id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Car listing deleted successfully." });
    });
});

// 4. Register an Admin Account
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    const sql = `INSERT INTO admins (username, password) VALUES (?, ?)`;
    db.run(sql, [username, password], function(err) {
        if (err) {
            if (err.message.includes("UNIQUE")) {
                return res.status(400).json({ error: "Username already taken." });
            }
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Admin registered successfully!" });
    });
});

// 5. Admin Log In Validation
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get(`SELECT * FROM admins WHERE username = ? AND password = ?`, [username, password], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(401).json({ error: "Invalid username or password." });
        res.json({ message: "Login successful!", username: row.username });
    });
});

// Start Server listening engine
app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT}`);
});