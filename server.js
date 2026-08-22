// 1. GET ALL SCHOOLS API (Sirritti maqaa column hunda unka waliin wal-fakkaasuu)
app.get('/api/schools', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM system_schools ORDER BY school_id DESC');
        res.json(result.rows);
    } catch (err) {
        console.error("Error fetching schools from database:", err);
        res.status(500).json({ error: "Database transaction error" });
    }
});

// 2. POST ADD NEW SCHOOL (FIXED: req.body variables matched exactly with HTML input names)
app.post('/api/schools', async (req, res) => {
    // HTML input names: school_name, school_level, ownership_type, principal_name, phone_number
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
