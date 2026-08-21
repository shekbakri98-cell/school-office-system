const { Pool } = require('pg');
require('dotenv').config();

// DATABASE_URL Render irratti yoo argame (Production), SSL fi URL qofa fayyadama
const isProduction = process.env.DATABASE_URL ? true : false;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL, // Render irratti kana dubbisa
    
    // Yoo Localhost ta'e hunda isaa asirraa dubbisa (DATABASE_URL yoo hin jirre)
    user: isProduction ? undefined : (process.env.DB_USER || 'postgres'),
    host: isProduction ? undefined : (process.env.DB_HOST || 'localhost'),
    database: isProduction ? undefined : (process.env.DB_NAME || 'education_office'),
    password: isProduction ? undefined : (process.env.DB_PASSWORD || 'password'),
    port: isProduction ? undefined : (process.env.DB_PORT || 5432),
    
    ssl: isProduction ? { rejectUnauthorized: false } : false
});

module.exports = pool;
