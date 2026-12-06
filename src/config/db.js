const mysql = require('mysql2/promise');

const host = process.env.DB_HOST || 'localhost';
const allowPublicKeyRetrieval = process.env.NODE_ENV !== 'production'
  && ['localhost', '127.0.0.1', '::1'].includes(host.toLowerCase());

const pool = mysql.createPool({
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'soundmindset',
  allowPublicKeyRetrieval,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  charset: 'utf8mb4'
});

module.exports = pool;
