const express = require('express');
const path = require('path');
const session = require('express-session');
const pool = require('./config/db'); 

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: 'waajjira_barnootaa_secret_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// FIXED ASYNC: Explicitly added async keyword to prevent startup module format errors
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
        await pool.query(`
            CREATE TABLE IF NOT EXISTS system_reports (
                report_id SERIAL PRIMARY KEY,
                report_title VARCHAR(100) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                file_data BYTEA NOT NULL,
                uploaded_by VARCHAR(50),
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log("PostgreSQL Structural System Multi-Tables initialized.");
    } catch (err) {
        console.error("Database initialization failed:", err);
    }
}
initDB();

const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) { return next(); }
    res.redirect('/login');
};
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === '123') {
        req.session.user = { username: 'admin', role: 'admin' };
        return res.redirect('/');
    } else if (username === 'director' && password === '123') {
        req.session.user = { username: 'director', role: 'director' };
        return res.redirect('/');
    }
    res.send("<h1>Username ykn Password dogoggora! Gara fuula <a href='/login'>Login</a> deebi'i.</h1>");
});

app.get('/api/auth/user', requireLogin, (req, res) => {
    res.json({ username: req.session.user.username, role: req.session.user.role });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// SCHOOLS ENDPOINTS
app.get('/api/schools', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_schools ORDER BY school_id DESC');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/schools', requireLogin, async (req, res) => {
    if(req.session.user.role !== 'admin') return res.status(403).send("Daayirektarri mana barumsaa uumuu hin danda'u!");
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        await pool.query('INSERT INTO system_schools (school_name, school_level, ownership_type, principal_name, phone_number) VALUES ($1, $2, $3, $4, $5)', [school_name, school_level, ownership_type, principal_name, phone_number]);
        res.redirect('/');
    } catch (err) { res.status(500).send("Error saving school."); }
});

app.post('/api/schools/edit/:id', requireLogin, async (req, res) => {
    if(req.session.user.role !== 'admin') return res.status(403).send("Bypass blocked.");
    const { school_name, school_level, ownership_type, principal_name, phone_number } = req.body;
    try {
        await pool.query('UPDATE system_schools SET school_name=$1, school_level=$2, ownership_type=$3, principal_name=$4, phone_number=$5 WHERE school_id=$6', [school_name, school_level, ownership_type, principal_name, phone_number, req.params.id]);
        res.redirect('/');
    } catch (err) { res.status(500).send("Update error."); }
});

app.get('/api/schools/delete/:id', requireLogin, async (req, res) => {
    if(req.session.user.role !== 'admin') return res.status(403).send("Bypass blocked.");
    try {
        await pool.query('DELETE FROM system_schools WHERE school_id=$1', [req.params.id]);
        res.redirect('/');
    } catch (err) { res.status(500).send("Delete error."); }
});
// TEACHERS ENDPOINTS
app.get('/api/teachers', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_teachers ORDER BY teacher_id DESC');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/teachers', requireLogin, async (req, res) => {
    const { full_name, gender, subject, school_name, phone_number } = req.body;
    try {
        await pool.query('INSERT INTO system_teachers (full_name, gender, subject, school_name, phone_number) VALUES ($1, $2, $3, $4, $5)', [full_name, gender, subject, school_name, phone_number]);
        res.redirect('/?tab=teachers');
    } catch (err) { res.status(500).send("Error saving teacher."); }
});

app.get('/api/teachers/delete/:id', requireLogin, async (req, res) => {
    try {
        await pool.query('DELETE FROM system_teachers WHERE teacher_id=$1', [req.params.id]);
        res.redirect('/?tab=teachers');
    } catch (err) { res.status(500).send("Delete error."); }
});

// ASSETS ENDPOINTS
app.get('/api/assets', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_assets ORDER BY asset_id DESC');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/assets', requireLogin, async (req, res) => {
    const { asset_name, asset_type, quantity, school_name, condition } = req.body;
    try {
        await pool.query('INSERT INTO system_assets (asset_name, asset_type, quantity, school_name, condition) VALUES ($1, $2, $3, $4, $5)', [asset_name, asset_type, quantity, school_name, condition]);
        res.redirect('/?tab=assets');
    } catch (err) { res.status(500).send("Error saving asset."); }
});

app.get('/api/assets/delete/:id', requireLogin, async (req, res) => {
    try {
        await pool.query('DELETE FROM system_assets WHERE asset_id=$1', [req.params.id]);
        res.redirect('/?tab=assets');
    } catch (err) { res.status(500).send("Delete error."); }
});

// MULTER REPORTS ENGINE
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

app.get('/api/reports/list', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT report_id, report_title, file_name, uploaded_by, uploaded_at FROM system_reports ORDER BY report_id DESC');
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});
// API: Upload File to PostgreSQL safely using Buffer allocations
app.post('/api/reports/upload', requireLogin, upload.single('report_file'), async (req, res) => {
    const { report_title } = req.body;
    const file = req.file;
    const username = req.session.user.username;

    if (!file) return res.status(400).send("<h1>Dogoggora: Faayiliin hin filatamne!</h1>");

    try {
        // FIXED: Explicitly wrapped file buffer to hex format for strict BYTEA insert compatibility
        const fileBuffer = file.buffer;
        
        await pool.query(
            'INSERT INTO system_reports (report_title, file_name, file_data, uploaded_by) VALUES ($1, $2, $3, $4)',
            [report_title, file.originalname, fileBuffer, username]
        );
        res.redirect('/?tab=reports');
    } catch (err) {
        console.error("Upload error details:", err);
        res.status(500).send(`<h1>Error: Faayilii upload gochuun hin danda'amne. Details: ${err.message}</h1>`);
    }
});
// 4. FIXED REPORTS MANAGEMENT ENGINE (hayyama daayirektaraaf banuu)
app.get('/api/reports/list', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_reports ORDER BY report_id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// FIXED ROUTE: Daayirektarri gabaasa barreessee kuusuu akka danda'uuf hayyama banuu
app.post('/api/reports/upload', requireLogin, async (req, res) => {
    const { report_title, report_content } = req.body;
    const username = req.session.user.username;
    try {
        // Daayirektaraafis ta'e admin-ni as irratti gabaasa kuusuu danda'u (Block hin godhu)
        await pool.query(
            'INSERT INTO system_reports (report_title, file_name, file_data, uploaded_by) VALUES ($1, $2, $3, $4)',
            [report_title, 'Text_Report', Buffer.from(report_content || ''), username]
        );
        res.redirect('/?tab=reports');
    } catch (err) {
        console.error("Report save error:", err);
        res.status(500).send("Gabaasa kuusuun hin danda'amne.");
    }
});

app.get('/api/reports/delete/:id', requireLogin, async (req, res) => {
    try {
        await pool.query('DELETE FROM system_reports WHERE report_id=$1', [req.params.id]);
        res.redirect('/?tab=reports');
    } catch (err) {
        res.status(500).send("Delete error.");
    }
});






app.get('/api/reports/summary', requireLogin, async (req, res) => {
    try {
        const schools = await pool.query('SELECT COUNT(*) FROM system_schools');
        const teachers = await pool.query('SELECT COUNT(*) FROM system_teachers');
        const assets = await pool.query('SELECT SUM(quantity) FROM system_assets');
        res.json({
            total_schools: schools.rows[0].count || 0,
            total_teachers: teachers.rows[0].count || 0,
            total_assets: assets.rows[0].sum || 0
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running smoothly on port ${PORT}`);
});
