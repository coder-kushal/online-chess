import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();
const env = process.env;

const db = mysql.createPool({
    host: env.DB_HOST,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME
});

export default db;