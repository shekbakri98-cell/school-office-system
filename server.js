const express = require('express');
const path = require('path');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Bootstrap fi CSS hundi akka sirriitti fe'amuuf kofla Root guutuu gadi dhiisna
app.use(express.static(__dirname));

// Kallattiin faayila index.html akka banu gochuuf
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API Daataa Mana Barumsaa Ol-kuusu (POST)
app.post('/api/schools', async (req, res) => {
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        await pool.query(
            `INSERT INTO schools (school_name, school_level, ownership_type, principal_name, phone_number) 
             VALUES ($1, $2, $3, $4, $5)`,
            [school_name, school_level, ownership_type, principal_name, phone_number]
        );
        res.redirect('/?success=true');
    } catch (err) {
        res.status(500).send("Dogoggorri uumameera: " + err.message);
    }
});

// API Tarree Maneen Barnootaa Fidu (GET)
app.get('/api/schools', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM schools ORDER BY school_id DESC');
        res.json(result.rows || []); // Yoo daataan hin jirre array duudaa deebisa
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Jalqaba Database uumi, erga inni xumuramee booda Server kaasi
const startServer = async () => {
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
        
        app.listen(PORT, () => {
            console.log(`Server kiyya port ${PORT} irratti ka'eera.`);
        });
    } catch (err) {
        console.error("Database connection failed:", err.message);
        app.listen(PORT, () => {
            console.log(`Server started with DB error on port ${PORT}`);
        });
    }
};

startServer();
