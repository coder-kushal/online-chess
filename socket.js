import db from "./database.js";

const exe = (query, values) => db.execute(query, values);

async function getRooms() {
    const [rooms] = await exe("select * from rooms");
    return rooms;
}

const rooms = await getRooms();
console.log(rooms);

async function getRoomIds() {
    const rooms = await getRooms();
    const ids = rooms.map(r => r.id);
    return ids;
}

async function getOpponent(id) {
    const rooms = await getRooms();
    for (const room of rooms) {
        if (room.white === id) return room.black;
        else if (room.black === id) return room.white;
    }
}

async function getRoomId(id) {
    const rooms = await getRooms();
    for (const room of rooms) {
        if (room.white === id) return room.id;
        else if (room.black === id) return room.id;
    }
}

async function getColor(id) {
    const rooms = await getRooms();
    for (const room of rooms) {
        if (room.white === id) return "white";
        if (room.black === id) return "black"; 
    }
}

export default function socketHandler(io) {

    io.on("connection", socket => {

        console.log("A user connected:", socket.id);

        socket.on("move", async (infos) => {
            const opp = await getOpponent(socket.id);
            if (!opp) return;
            socket.to(opp).emit("updateMove", infos);
        });

        socket.on("createRoom", async (roomId, choiceColor) => {
            const roomIds = await getRoomIds();
            if (roomIds.includes(roomId)) return socket.emit("roomAlreadyExist");
            await exe(`insert into rooms(id, ${choiceColor}) values(?, ?)`, [roomId, socket.id]);
            socket.join(roomId);
            socket.emit("appendInfo", roomId, choiceColor);
        });

        socket.on("joinRoom", async (enteredRoomId) => {
            const roomIds = await getRoomIds();
            if (!roomIds.includes(enteredRoomId)) return socket.emit("roomNotFound");
            let color;
            const rooms = await getRooms();
            for (const room of rooms) {
                if (room.id === enteredRoomId) {
                    if (room.white && room.black) return socket.emit("maxPlayerReached");
                    color = room.white ? "black" : "white";
                }
            }
            await exe(`update rooms set ${color}=? where id=?`, [socket.id, enteredRoomId]);
            socket.join(enteredRoomId);
            socket.to(enteredRoomId).emit("appendJoinInfo", socket.id);
        });

        socket.on("infoHtml", async (html) => {
            const opp = await getOpponent(socket.id);
            if (!opp) return;
            socket.to(opp).emit("sentHtml", html);
        });

        socket.on("deleteRoom", async () => {
            const room = await getRoomId(socket.id);
            if (!room) return;
            socket.leave(room);
            await exe(`delete from rooms where id=?`, [room]);
        });

        socket.on('resign', async () => {
            const color = await getColor(socket.id);
            const roomId = await getRoomId(socket.id);
            io.to(roomId).emit("resined", color);
        });

        socket.on("disconnect", async () => {
            const room = await getRoomId(socket.id);
            if (!room) return;
            await exe("delete from rooms where id=?", [room]);
            socket.to(room).emit("opponentDisconnected");
            socket.leave(room);
        });
    });
}