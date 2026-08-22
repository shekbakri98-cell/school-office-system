const express = require('express');
const path = require('path');
const session = require('express-session');
const pool = require('./config/db'); 

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session Middleware setup for secure login sessions
app.use(session({
    secret: 'waajjira_barnootaa_secret_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Multi-Table Initializer (Tables for Schools, Teachers, and Assets)
async function initDB() {
    try {
        // 1. Schools Table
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
        // 2. Teachers Table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS system_teachers (
                teacher_id SERIAL PRIMARY KEY,
                full_name VARCHAR(100) NOT NULL,
                gender VARCHAR(20),
                subject VARCHAR(50),
                school_name VARCHAR(100),
                phone_number VARCHAR(50)
            )
        `);
        // 3. Assets/Qabeenya Table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS system_assets (
                asset_id SERIAL PRIMARY KEY,
                asset_name VARCHAR(100) NOT NULL,
                asset_type VARCHAR(50),
                quantity INT,
                school_name VARCHAR(100),
                condition VARCHAR(50)
            )
        `);
        console.log("PostgreSQL Multi-Tables checked/created successfully.");
    } catch (err) {
        console.error("Database structural multi-table creation failed:", err);
    }
}
initDB();

// Authentication Authentication Middleware Guard Router
const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) {
        return next();
    }
    res.redirect('/login');
};
// 1. LOGIN AUTHENTICATION ROUTERS
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    // Hardcoded credentials for system gatekeeping security parameters
    if (username === 'admin' && password === '123') {
        req.session.user = { username: 'admin', role: 'administrator' };
        return res.redirect('/');
    }
    res.send("<h1>Username ykn Password dogoggora! Gara fuula <a href='/login'>Login</a> deebi'i.</h1>");
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// 2. SCHOOLS CRUD ENGINE (With Delete and Edit Parameters)
app.get('/api/schools', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_schools ORDER BY school_id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/schools', requireLogin, async (req, res) => {
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        await pool.query(
            'INSERT INTO system_schools (school_name, school_level, ownership_type, principal_name, phone_number) VALUES ($1, $2, $3, $4, $5)',
            [school_name, school_level, ownership_type, principal_name, phone_number]
        );
        res.redirect('/');
    } catch (err) {
        res.status(500).send("Error saving school.");
    }
});

app.post('/api/schools/edit/:id', requireLogin, async (req, res) => {
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        await pool.query(
            'UPDATE system_schools SET school_name=$1, school_level=$2, ownership_type=$3, principal_name=$4, phone_number=$5 WHERE school_id=$6',
            [school_name, school_level, ownership_type, principal_name, phone_number, req.params.id]
        );
        res.redirect('/');
    } catch (err) {
        res.status(500).send("Update error.");
    }
});

app.get('/api/schools/delete/:id', requireLogin, async (req, res) => {
    try {
        await pool.query('DELETE FROM system_schools WHERE school_id=$1', [req.params.id]);
        res.redirect('/');
    } catch (err) {
        res.status(500).send("Delete error.");
    }
});
// 3. TEACHERS REGISTRATION ENGINE
app.get('/api/teachers', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_teachers ORDER BY teacher_id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/teachers', requireLogin, async (req, res) => {
    const { full_name, gender, subject, school_name, phone_number } = req.body;
    try {
        await pool.query(
            'INSERT INTO system_teachers (full_name, gender, subject, school_name, phone_number) VALUES ($1, $2, $3, $4, $5)',
            [full_name, gender, subject, school_name, phone_number]
        );
        res.redirect('/?tab=teachers');
    } catch (err) {
        res.status(500).send("Error saving teacher.");
    }
});

app.get('/api/teachers/delete/:id', requireLogin, async (req, res) => {
    try {
        await pool.query('DELETE FROM system_teachers WHERE teacher_id=$1', [req.params.id]);
        res.redirect('/?tab=teachers');
    } catch (err) {
        res.status(500).send("Delete error.");
    }
});

// 4. ASSETS (QABEENYA) REGISTRATION ENGINE
app.get('/api/assets', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_assets ORDER BY asset_id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/assets', requireLogin, async (req, res) => {
    const { asset_name, asset_type, quantity, school_name, condition } = req.body;
    try {
        await pool.query(
            'INSERT INTO system_assets (asset_name, asset_type, quantity, school_name, condition) VALUES ($1, $2, $3, $4, $5)',
            [asset_name, asset_type, quantity, school_name, condition]
        );
        res.redirect('/?tab=assets');
    } catch (err) {
        res.status(500).send("Error saving asset.");
    }
});

app.get('/api/assets/delete/:id', requireLogin, async (req, res) => {
    try {
        await pool.query('DELETE FROM system_assets WHERE asset_id=$1', [req.params.id]);
        res.redirect('/?tab=assets');
    } catch (err) {
        res.status(500).send("Delete error.");
    }
});

// Primary Entry point layout security guard
app.get('/', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running smoothly on port ${PORT}`);
});
