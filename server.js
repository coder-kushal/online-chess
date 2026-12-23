import express from "express";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import socketHandler from "./socket.js";
import dotenv from "dotenv";

dotenv.config();Server
const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
app.use(express.static(path.resolve("public")));

const io = new Server(server);
socketHandler(io);

server.listen(PORT, () => {
    console.log("Server is running at http://localhost:3000");
});
