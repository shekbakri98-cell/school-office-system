const { Pool } = require('pg');
require('dotenv').config();

// Yoo Render irratti ta'e connection string fayyadama, yoo local ta'e xirree XAMPP/Localhost
const isProduction = process.env.NODE_ENV === 'production';

const pool = new Pool({
    connectionString: isProduction ? process.env.DATABASE_URL : undefined,
    // Config local (XAMPP/PostgreSQL local yoo ta'e)
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'education_office',
    password: process.env.DB_PASSWORD || 'password',
    port: process.env.DB_PORT || 5432,
    ssl: isProduction ? { rejectUnauthorized: false } : false
});

module.exports = pool;

