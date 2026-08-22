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
// Database Multi-Table Seeder (Tables for Schools, Teachers, and Assets)
async function initDB() {
    try {
        // 1. Schools Table Verification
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

        // 2. Teachers Table Verification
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

        // 3. Assets Table Verification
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

        // MOCK SEEDING: Seed sample teacher datasets if empty
        const checkTeachers = await pool.query('SELECT COUNT(*) FROM system_teachers');
        if (parseInt(checkTeachers.rows[0].count) === 0) {
            await pool.query(`
                INSERT INTO system_teachers (full_name, gender, subject, school_name, phone_number) VALUES
                ('Barsiisa Alamaayyoo Tolasaa', 'Dhiira', 'Mathematics', 'Ifa Boruu', '+251911002233'),
                ('Barsiisandee Caaltuu Damisee', 'Dhalaa', 'English Language', 'Ifa Boruu', '+251912445566'),
                ('Barsiisa Keenaa Tarfassa', 'Dhiira', 'Physics', 'Biftu Jimmata', '+251920778899'),
                ('Barsiisandee Toftuu Gadaa', 'Dhalaa', 'Chemistry', 'Biftu Jimmata', '+251935112244')
            `);
            console.log("Mock teacher data seeded successfully.");
        }

        // MOCK SEEDING: Seed sample asset datasets if empty
        const checkAssets = await pool.query('SELECT COUNT(*) FROM system_assets');
        if (parseInt(checkAssets.rows[0].count) === 0) {
            await pool.query(`
                INSERT INTO system_assets (asset_name, asset_type, quantity, school_name, condition) VALUES
                ('Kompiutara Dell Core i5', 'Meeshaa Elektrooniks', 45, 'Ifa Boruu', 'Gaarii'),
                ('Kofloo Barataa (Desks)', 'Meeshaa Mana Barumsaa', 240, 'Ifa Boruu', 'Hojii Irra Jiru'),
                ('Pirojekitara Epson HD', 'Meeshaa Elektrooniks', 8, 'Biftu Jimmata', 'Gaarii'),
                ('Meeshaa Lab (Microscopes)', 'Meeshaa Saayinsii', 15, 'Biftu Jimmata', 'Kan Mana Suphaa jiru')
            `);
            console.log("Mock assets data seeded successfully.");
        }

        console.log("PostgreSQL Multi-Tables checked and populated.");
    } catch (err) {
        console.error("Database structural multi-table creation or seeding failed:", err);
    }
}
        // 4. Reports Upload Tracking Table (Haaraa)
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

initDB();

const requireLogin = (req, res, next) => {
    if (req.session && req.session.user) { return next(); }
    res.redirect('/login');
};
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// FIXED: Authentication with explicit support for Director login role access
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

// SCHOOLS CRUD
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
// TEACHERS CRUD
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

// ASSETS CRUD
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

// Gabaasa Guutuu (Summary Reports API Engine for Director metrics)
app.get('/api/reports/summary', requireLogin, async (req, res) => {
    try {
        const schools = await pool.query('SELECT COUNT(*) FROM system_schools');
        const teachers = await pool.query('SELECT COUNT(*) FROM system_teachers');
        const assets = await pool.query('SELECT SUM(quantity) FROM system_assets');
        res.json({
            total_schools: schools.rows[0].count,
            total_teachers: teachers.rows[0].count,
            total_assets: assets.rows[0].sum || 0
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/', requireLogin, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
// 5. DIRECTORS: REPORT FILE UPLOAD & DOWNLOAD ENGINE
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

// API: Get List of Uploaded Files
app.get('/api/reports/list', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT report_id, report_title, file_name, uploaded_by, uploaded_at FROM system_reports ORDER BY report_id DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API: Upload File to PostgreSQL
app.post('/api/reports/upload', requireLogin, upload.single('report_file'), async (req, res) => {
    const { report_title } = req.body;
    const file = req.file;
    const username = req.session.user.username;

    if (!file) return res.status(400).send("Mallattoo faayilii dhabameera.");

    try {
        await pool.query(
            'INSERT INTO system_reports (report_title, file_name, file_data, uploaded_by) VALUES ($1, $2, $3, $4)',
            [report_title, file.originalname, file.buffer, username]
        );
        res.redirect('/?tab=reports');
    } catch (err) {
        console.error(err);
        res.status(500).send("Error uploading report file.");
    }
});

// API: Download Binary File safely from PostgreSQL
app.get('/api/reports/download/:id', requireLogin, async (req, res) => {
    try {
        const result = await pool.query('SELECT file_name, file_data FROM system_reports WHERE report_id=$1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).send("Faayiliin hin argamne.");

        const { file_name, file_data } = result.rows[0];
        res.setHeader('Content-Disposition', `attachment; filename="${file_name}"`);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.send(file_data);
    } catch (err) {
        res.status(500).send("Download error.");
    }
});

app.listen(PORT, () => { console.log(`Server is running smoothly on port ${PORT}`); });
