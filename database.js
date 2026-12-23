
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { readFileSync } from "fs";

dotenv.config();

const env = process.env;

const db = mysql.createPool({
    host: env.DB_HOST,
    port: Number(env.DB_PORT || 4000),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,

    ssl: {
        ca: readFileSync(env.DB_SSL_CA || "/etc/secrets/ca.pem"),
        rejectUnauthorized: true
    }
});

export default db;
