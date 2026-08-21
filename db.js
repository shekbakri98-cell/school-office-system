const { Pool } = require('pg');
require('dotenv').config();

// Render irratti yoo ta'e DATABASE_URL qofa fayyadama
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

module.exports = pool;
