const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL Connection Pool (Render Live Database)
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Database Initializer Table (Yoo kuusaa keessa hin jirre uuma)
async function initDB() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS system_schools (
                school_id SERIAL PRIMARY KEY,
                school_name VARCHAR(100) NOT NULL,
                school_level VARCHAR(50),
                ownership_type VARCHAR(50),
                principal_name VARCHAR(100),
                phone_number VARCHAR(50)
            )
        `);
        console.log("PostgreSQL system_schools table verified/created.");
    } catch (err) {
        console.error("Database table initialization failed:", err);
    }
}
initDB();
// 1. GET ALL SCHOOLS FOR JAVASCRIPT FETCH API
app.get('/api/schools', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_schools ORDER BY school_id DESC');
        res.json(result.rows);
    } catch (err) {
        console.error("Error fetching schools from database:", err);
        res.status(500).json({ error: "Database transaction error" });
    }
});

// 2. POST ADD NEW SCHOOL FROM HTML FORM SUBMISSION
app.post('/api/schools', async (req, res) => {
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        await pool.query(
            'INSERT INTO system_schools (school_name, school_level, ownership_type, principal_name, phone_number) VALUES ($1, $2, $3, $4, $5)',
            [school_name, school_level, ownership_type, principal_name, phone_number]
        );
        res.redirect('/');
    } catch (err) {
        console.error("Error saving new school record:", err);
        res.status(500).send("<h1>Kuusaa irratti dogoggorri uumame.</h1>");
    }
});

// Basic test route to verify server live status
app.get('/status', (req, res) => {
    res.json({ status: "Live", message: "Node.js school service running successfully." });
});

// Render index layout file safely from public directory path
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running smoothly on port ${PORT}`);
});
