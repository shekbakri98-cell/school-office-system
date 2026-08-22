const { Pool } = require('pg');
require('dotenv').config();

// FIXED DETECTOR: Yoo DATABASE_URL qabaate, local parameters guutummaatti dhiisee pool cloud qofa uuma
const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
    connectionString: connectionString,
    // Yoo DATABASE_URL hin jirre (localhost/local machine irratti) qofa kanaan gadii fayyadama
    ...(connectionString ? {
        ssl: { rejectUnauthorized: false }
    } : {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        database: process.env.DB_NAME || 'education_office',
        password: process.env.DB_PASSWORD || 'password',
        port: process.env.DB_PORT || 5432,
        ssl: false
    })
});

module.exports = pool;
