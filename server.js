const express = require('express');
const path = require('path');
const pool = require('./config/db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// 1. Gabatee Mana Barumsaaf Table Uumuu (Yoo hin jirre)
const initDB = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS schools (
                school_id SERIAL PRIMARY KEY,
                school_name VARCHAR(150) NOT NULL,
                school_level VARCHAR(50),
                ownership_type VARCHAR(50),
                principal_name VARCHAR(100),
                phone_number VARCHAR(20)
            );
        `);
        console.log("Gabateen PostgreSQL sirriitti uumameera.");
    } catch (err) {
        console.error("Ergaa dogoggora DB:", err.message);
    }
};
initDB();

// 2. API Daataa Mana Barumsaa Ol-kuusu (POST)
app.post('/api/schools', async (req, res) => {
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        const result = await pool.query(
            `INSERT INTO schools (school_name, school_level, ownership_type, principal_name, phone_number) 
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [school_name, school_level, ownership_type, principal_name, phone_number]
        );
        res.redirect('/?success=true');
    } catch (err) {
        res.status(500).send("Dogoggorri uumameera: " + err.message);
    }
});

// 3. API Tarree Maneen Barnootaa Fidu (GET)
app.get('/api/schools', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM schools ORDER BY school_id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server kiyya port ${PORT} irratti ka'eera.`);
});

