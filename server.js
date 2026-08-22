const express = require('express');
const path = require('path');
const session = require('express-session');
const pool = require('./config/db'); 

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'waajjira_barnootaa_secret_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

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
        // FIXED TABLE: file_data changes to TEXT type to perfectly support Base64 string data bypass
        await pool.query(`
            CREATE TABLE IF NOT EXISTS system_reports (
                report_id SERIAL PRIMARY KEY,
                report_title VARCHAR(100) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                file_data TEXT NOT NULL,
                uploaded_by VARCHAR(50),
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("PostgreSQL Multi-Tables checked successfully.");
    } catch (err) {
        console.error("Database initialization failed:", err);
    }
}
initDB();

const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) { return next(); }
    res.redirect('/login');
};
// AUTH REGION
app.get('/login', (req, res) => { res.sendFile(path.join(__dirname, 'public', 'login.html')); });
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === '123') { req.session.user = { username: 'admin', role: 'admin' }; return res.redirect('/'); }
    else if (username === 'director' && password === '123') { req.session.user = { username: 'director', role: 'director' }; return res.redirect('/'); }
    res.send("<h1>Login Error.</h1>");
});
app.get('/api/auth/user', requireLogin, (req, res) => { res.json({ username: req.session.user.username, role: req.session.user.role }); });
app.get('/logout', (req, res) => { req.session.destroy(); res.redirect('/login'); });

// SCHOOLS CRUD
app.get('/api/schools', requireLogin, async (req, res) => {
    try { const result = await pool.query('SELECT * FROM system_schools ORDER BY school_id DESC'); res.json(result.rows); }
    catch (err) { res.status(500).json({ error: err.message }); }
});
app.post('/api/schools', requireLogin, async (req, res) => {
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try { await pool.query('INSERT INTO system_schools (school_name, school_level, ownership_type, principal_name, phone_number) VALUES ($1, $2, $3, $4, $5)', [school_name, school_level, ownership_type, principal_name, phone_number]); res.redirect('/'); }
    catch (err) { res.status(500).send("Error."); }
});
app.get('/api/schools/delete/:id', requireLogin, async (req, res) => {
    try { await pool.query('DELETE FROM system_schools WHERE school_id=$1', [req.params.id]); res.redirect('/'); }
    catch (err) { res.status(500).send("Error."); }
});

// TEACHERS CRUD
app.get('/api/teachers', requireLogin, async (req, res) => {
    try { const result = await pool.query('SELECT * FROM system_teachers ORDER BY teacher_id DESC'); res.json(result.rows); }
    catch (err) { res.status(500).json({ error: err.message }); }
});
app.post('/api/teachers', requireLogin, async (req, res) => {
    const { full_name, gender, subject, school_name, phone_number } = req.body;
    try { await pool.query('INSERT INTO system_teachers (full_name, gender, subject, school_name, phone_number) VALUES ($1, $2, $3, $4, $5)', [full_name, gender, subject, school_name, phone_number]); res.redirect('/?tab=teachers'); }
    catch (err) { res.status(500).send("Error."); }
});
app.get('/api/teachers/delete/:id', requireLogin, async (req, res) => {
    try { await pool.query('DELETE FROM system_teachers WHERE teacher_id=$1', [req.params.id]); res.redirect('/?tab=teachers'); }
    catch (err) { res.status(500).send("Error."); }
});

// ASSETS CRUD
app.get('/api/assets', requireLogin, async (req, res) => {
    try { const result = await pool.query('SELECT * FROM system_assets ORDER BY asset_id DESC'); res.json(result.rows); }
    catch (err) { res.status(500).json({ error: err.message }); }
});
app.post('/api/assets', requireLogin, async (req, res) => {
    const { asset_name, asset_type, quantity, school_name, condition } = req.body;
    try { await pool.query('INSERT INTO system_assets (asset_name, asset_type, quantity, school_name, condition) VALUES ($1, $2, $3, $4, $5)', [asset_name, asset_type, quantity, school_name, condition]); res.redirect('/?tab=assets'); }
    catch (err) { res.status(500).send("Error."); }
});
app.get('/api/assets/delete/:id', requireLogin, async (req, res) => {
    try { await pool.query('DELETE FROM system_assets WHERE asset_id=$1', [req.params.id]); res.redirect('/?tab=assets'); }
    catch (err) { res.status(500).send("Error."); }
});

// FIXED BASE64 FILE UPLOAD APIS
app.get('/api/reports/list', requireLogin, async (req, res) => {
    try { const result = await pool.query('SELECT report_id, report_title, file_name, uploaded_by FROM system_reports ORDER BY report_id DESC'); res.json(result.rows); }
    catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/reports/upload-base64', requireLogin, async (req, res) => {
    const { report_title, file_name, file_base64 } = req.body;
    const username = req.session.user.username;
    try {
        await pool.query(
            'INSERT INTO system_reports (report_title, file_name, file_data, uploaded_by) VALUES ($1, $2, $3, $4)',
            [report_title, file_name, file_base64, username]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

app.get('/api/reports/download/:id', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT file_name, file_data FROM system_reports WHERE report_id=$1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).send("File not found.");
        res.json(result.rows); // Sends base64 string downstream to client safely
    } catch (err) { res.status(500).send("Error."); }
});

app.get('/api/reports/summary', requireLogin, async (req, res) => {
    try {
        const schools = await pool.query('SELECT COUNT(*) FROM system_schools');
        const teachers = await pool.query('SELECT COUNT(*) FROM system_teachers');
        const assets = await pool.query('SELECT SUM(quantity) FROM system_assets');
        res.json({ total_schools: schools.rows.count || 0, total_teachers: teachers.rows.count || 0, total_assets: assets.rows.sum || 0 });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/', requireLogin, (req, res) => { res.sendFile(path.join(__dirname, 'public', 'index.html')); });
app.listen(PORT, () => { console.log(`Server running smoothly on port ${PORT}`); });
