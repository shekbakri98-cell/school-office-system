const { Pool } = require('pg');
require('dotenv').config();

// ADVANCED DETECTOR: Yoo DATABASE_URL Render irraa dhufe jiraate, ofumaan cloud fayyadama
const useRenderCloud = process.env.DATABASE_URL ? true : false;

const pool = new Pool({
    connectionString: useRenderCloud ? process.env.DATABASE_URL : undefined,
    
    // Config Localhost (XAMPP / Local PostgreSQL yoo ta'e qofa hojjeta)
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'education_office',
    password: process.env.DB_PASSWORD || 'password',
    port: process.env.DB_PORT || 5432,
    
    // SSL setting for Render live deployment database configuration
    ssl: useRenderCloud ? { rejectUnauthorized: false } : false
});

module.exports = pool;
