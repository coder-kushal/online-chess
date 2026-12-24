const socket = io();
socket.on("connect", () => {
    console.log("Connected to server:", socket.id);
})
socket.on("updateMove", (infos) => {
    ownMove = false;
    pieces = infos.pieces;
    last_move = infos.lastMove;
    update();
})const socket = io();
socket.on("connect", () => {
    console.log("Connected to server:", socket.id);
})
socket.on("updateMove", (infos) => {
    ownMove = false;
    pieces = infos.pieces;
    last_move = infos.lastMove;
    update();
})

const board = document.querySelector(".board");
const square = Array.from(document.getElementsByClassName("square")); // array of 64 squares
const container = document.querySelector(".promotion-container");
const winOverlay = document.getElementById('winner-overlay');
const who = document.querySelector("#who"); // white or black or draw
const how = document.querySelector("#how"); // by checkmate, by stalemate, .....
const no_of_moves = document.querySelector("#moves");
const closeBtn = document.getElementById('close-popup-btn');
const createRoomBtn = document.querySelector("#create-room");
const resignBtn = document.querySelector("#resign");
resignBtn.hidden = true;
const resetBtn = document.querySelector("#reset");
const undoBtn = document.querySelector("#undo");
const flipBtn = document.querySelector("#flip");
const exitBtn = document.querySelector("#exit");
exitBtn.hidden = true;
const joinRoomBtn = document.querySelector("#join-room");
const startMatchBtn = document.getElementById("start-match-making");
const notations = document.querySelector(".notations");
const roomInfoEl = document.querySelector(".room-info");
const roomIdEl = document.querySelector("#room-id");
const whitePlayerEl = document.querySelector("#white-player");
const blackPlayerEl = document.querySelector("#black-player");
const moveSound = new Audio("Sounds/move.mp3");
const captureSound = new Audio("Sounds/capture.mp3");
const notifySound = new Audio("Sounds/notify.mp3");
const startPos = [ // starting configuration of pieces
    "Pieces/rook-black.svg", "Pieces/knight-black.svg", "Pieces/bishop-black.svg", "Pieces/queen-black.svg", "Pieces/king-black.svg", "Pieces/bishop-black.svg", "Pieces/knight-black.svg", "Pieces/rook-black.svg",
    "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg",
    "", "", "", "", "", "", "", "",
    "", "", "", "", "", "", "", "",
    "", "", "", "", "", "", "", "",
    "", "", "", "", "", "", "", "",
    "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg",
    "Pieces/rook-white.svg", "Pieces/knight-white.svg", "Pieces/bishop-white.svg", "Pieces/queen-white.svg", "Pieces/king-white.svg", "Pieces/bishop-white.svg", "Pieces/knight-white.svg", "Pieces/rook-white.svg"
];
const storedMoves = []; // stores every last move
const storedPositions = []; // stores all positions
const storedNotations = []; // stores all notations
const count = arr => arr.filter(p => p !== "").length;
let w_s_c_right = true;
let w_l_c_right = true;
let b_s_c_right = true;
let b_l_c_right = true;
let storedCaslingRights = [[w_s_c_right, w_l_c_right, b_s_c_right, b_l_c_right]];
let infos = new Object();
let promoTimer;
let promoPromise;
let moveCount = 1; // counts the no. of moves
let whiteTurn = true; // true -> white's turn | false -> black's turn
let myColor = null;
let pieces = [...startPos]; // stores the current position of the pieces
let lastPosition = [];
let last_move = new Object(); // piece, color, from, to, capture, promotionSquare, promotedPiece
let currentMoveNotation;
let attacked_Squares = []; // stores those squares which are currently attacked by current turn's opponent 
let ownMove = true;
let allowed = true;
render(pieces);

function removeClass() {
    document.querySelector(".selected")?.classList.remove("selected");
    document.querySelectorAll(".highlight, .enPassant, .short_castle, .long_castle").forEach(h => {
        h.classList.remove("highlight", "enPassant", "short_castle", "long_castle");
    });
}

function assignLastMove(selected, i) {
    last_move.piece = `${selected.querySelector("img").getAttribute("src")}`.split("/")[1].split(".")[0].split("-")[0];
    last_move.color = `${selected.querySelector("img").getAttribute("src")}`.split("/")[1].split(".")[0].split("-")[1];
    last_move.from = square.indexOf(selected);
    last_move.to = i;
    last_move.capture = count(pieces) < count(lastPosition); // true or false
    last_move.promotionSquare = -1;
    last_move.promotedPiece = null;
}

function markCheck() {
    if (isCheck()) {
        let color = whiteTurn ? "white" : "black";
        square[pieces.indexOf(`Pieces/king-${color}.svg`)].classList.add("check");
    }
}

function render(pieces) { // places the pieces into the board from 'pieces' array
    whiteTurn ? board.classList.add("white-turn") : board.classList.remove("white-turn");
    if (storedMoves.length === 0) {
        undoBtn.hidden = true;
        resignBtn.hidden = true;
        resetBtn.hidden = true;
        if (!myColor) {
            createRoomBtn.hidden = false;
            joinRoomBtn.hidden = false;
            startMatchBtn.hidden = false;
        }
    }
    else {
        if(!myColor) {
            undoBtn.hidden = false;
            resetBtn.hidden = false;
        }
        startMatchBtn.hidden = true;
        createRoomBtn.hidden = true;
        joinRoomBtn.hidden = true;
    }
    storedPositions.push([...pieces]);
    document.querySelector(".check")?.classList.remove("check");
    square.forEach((s, i) => {
        s.innerHTML = "";
        if (pieces[i] !== "") {
            let img = document.createElement("img");
            img.src = pieces[i];
            img.classList.add("piece");
            s.appendChild(img);
        }
    });
}

async function update() {
    castle_update();
    await checkPromotion();
    storedMoves.push([last_move.piece, last_move.color, last_move.from, last_move.to, last_move.capture, last_move.promotionSquare, last_move.promotedPiece]);
    infos.pieces = pieces;
    infos.lastMove = last_move;
    whiteTurn = !whiteTurn;
    if (whiteTurn) moveCount++;
    document.querySelectorAll(".last-move-highlight").forEach(sq => sq.classList.remove("last-move-highlight"));
    render(pieces);
    if (last_move.capture) captureSound.play();
    else moveSound.play();
    square[last_move.from].classList.add("last-move-highlight");
    square[last_move.to].classList.add("last-move-highlight");
    attacked_Squares = attackedSquares(pieces, whiteTurn); // it calculates the attacked squares of !whiteTurn
    if (last_move.piece) appendNotation();
    storedCaslingRights.push([w_s_c_right, w_l_c_right, b_s_c_right, b_l_c_right]);
    markCheck();
    if (ownMove) socket.emit("move", infos);
    else ownMove = true;
    checkGameOver();
}

square.forEach((s, i) => {
    s.addEventListener("click", () => {
        if ((myColor === null || (whiteTurn === (myColor === "white"))) && allowed) {
            lastPosition = [...pieces];
            const selected = document.querySelector(".selected");
            if (selected) {
                if (s === selected) return removeClass();
                if (!s.classList.contains("highlight")) {
                    removeClass();
                    return s.click();
                }
                const from = square.indexOf(selected);
                const src = selected.querySelector("img").getAttribute("src");
                if (s.classList.contains("enPassant")) pieces[src.includes("white") ? i + 8 : i - 8] = "";
                if (s.classList.contains("short_castle")) { pieces[i - 1] = pieces[i + 1]; pieces[i + 1] = ""; } // move the rook
                if (s.classList.contains("long_castle")) { pieces[i + 1] = pieces[i - 2]; pieces[i - 2] = ""; }   // move the rook
                pieces[from] = "";
                pieces[i] = src;
                assignLastMove(selected, i);
                removeClass();
                update();
                return;
            }
            else {
                if (pieces[i] !== "") {
                    if (pieces[i].includes(whiteTurn ? "white" : "black")) {
                        s.classList.add("selected");
                    }
                    let isWhite = pieces[i].includes("white");
                    let piece = pieces[i].split("/")[1].split("-")[0];
                    let move = piece === "knight" ? knight_move(i).map(m => [m]) : piece === "bishop" ? bishop_move(i) : piece === "rook" ? rook_move(i) : piece === "queen" ? queen_move(i) : piece === "king" ? king_move(i).map(m => [m]) : null;

                    if (piece !== "pawn") {
                        if (whiteTurn === isWhite) {
                            for (let j of move) {
                                for (let k of j) {
                                    if (pieces[k].includes(whiteTurn ? "white" : "black")) break;
                                    if (pieces[k].includes(!whiteTurn ? "white" : "black")) {
                                        square[k].classList.add("highlight");
                                        break;
                                    }
                                    square[k].classList.add("highlight");
                                }
                            }
                            if (piece === "king") {
                                if (pieces[i + 1] === "" && pieces[i + 2] === "" && (whiteTurn ? w_s_c_right : b_s_c_right) && !isCheck() && !attacked_Squares.includes(i + 1) && !attacked_Squares.includes(i + 2)) {
                                    square[i + 2].classList.add("highlight");
                                    square[i + 2].classList.add("short_castle");
                                }
                                if (pieces[i - 1] === "" && pieces[i - 2] === "" && pieces[i - 3] === "" && (whiteTurn ? w_l_c_right : b_l_c_right) && !isCheck() && !attacked_Squares.includes(i - 1) && !attacked_Squares.includes(i - 2)) {
                                    square[i - 2].classList.add("highlight");
                                    square[i - 2].classList.add("long_castle");
                                }
                            }
                        }
                    }
                    else {
                        if (whiteTurn === isWhite) {
                            let pmove = pawn_move(whiteTurn ? "white" : "black", i);
                            for (let k of pmove[0]) {
                                if (pieces[k] !== "") break;
                                square[k].classList.add("highlight");
                            }
                            for (let k of pmove[1]) {
                                if (pieces[k].includes(whiteTurn ? "black" : "white")) square[k].classList.add("highlight");
                            }
                            if (is_en_passant(whiteTurn ? "white" : "black", i)) {
                                let enSquare = whiteTurn ? last_move.from + 8 : last_move.from - 8;
                                square[enSquare].classList.add("highlight");
                                square[enSquare].classList.add("enPassant");
                            }
                        }
                    }
                }
                removeIllegalHighlights();
            }
        }
    }
    );
});

function removeIllegalHighlights() {
    document.querySelectorAll(".highlight").forEach(h => {
        let tempPos = [...pieces];
        let to = square.indexOf(h);
        let from = square.indexOf(document.querySelector(".selected"));
        tempPos[to] = tempPos[from];
        tempPos[from] = "";
        if (h.classList.contains("enPassant")) tempPos[whiteTurn ? to + 8 : to - 8] = "";
        if (!isLegalPos(tempPos, !whiteTurn)) h.classList.remove("highlight", "enPassant");
    })
}

const KNIGHT_OFFSETS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
];

const KING_OFFSETS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
];

const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [0, -1], [0, 1], [1, 0]];

const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function stepMoves(index, offsets) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    const pmove = [];
    for (const [dr, dc] of offsets) {
        const r = row + dr;
        const c = col + dc;
        if (onBoard(r, c)) pmove.push(r * 8 + c);
    }
    return pmove;
}

function slideMoves(index, dirs) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    return dirs.map(([dr, dc]) => {
        const line = [];
        let r = row + dr;
        let c = col + dc;
        while (onBoard(r, c)) {
            line.push(r * 8 + c);
            r += dr;
            c += dc;
        }
        return line;
    });
}

const knight_move = (index) => stepMoves(index, KNIGHT_OFFSETS);
const king_move = (index) => stepMoves(index, KING_OFFSETS);
const bishop_move = (index) => slideMoves(index, BISHOP_DIRS);
const rook_move = (index) => slideMoves(index, ROOK_DIRS);
const queen_move = (index) => [...bishop_move(index), ...rook_move(index)];

function pawn_move(color, index) {
    let col = (index % 8) + 1;
    let pindex = [[], []];
    const start_index = color === "white" ? [48, 49, 50, 51, 52, 53, 54, 55] : [8, 9, 10, 11, 12, 13, 14, 15];
    if (start_index.includes(index)) {
        pindex[0].push(...(color === "white" ? [index - 8, index - 16] : [index + 8, index + 16]));
    } else {
        pindex[0].push(color === "white" ? index - 8 : index + 8);
    }
    if (col == 1) {
        pindex[1].push(color === "white" ? index - 7 : index + 9);
    } else if (col == 8) {
        pindex[1].push(color === "white" ? index - 9 : index + 7);
    } else {
        pindex[1].push(...(color === "white" ? [index - 9, index - 7] : [index + 9, index + 7]));
    }
    return pindex;
}

function checkPromotion() {
    const i = pieces.findIndex((p, i) => p.includes("pawn") && (i < 8 || i > 55));
    if (i === -1) return;
    const color = pieces[i].includes("white") ? "white" : "black";
    last_move.promotionSquare = i;
    document.querySelectorAll(".promotion img").forEach(img => {
        img.src = `Pieces/${img.parentElement.id}-${color}.svg`;
    });
    container.classList.remove("hidden");
    clearTimeout(promoTimer);
    let p = new Promise(resolve => {
        promoPromise = resolve
    });
    promoTimer = setTimeout(() => {
        container.classList.add("hidden");
        last_move.promotedPiece = "Q";
        pieces[last_move.promotionSquare] = `Pieces/queen-${color}.svg`;
        promoPromise();
    }, 5000)
    return p;
}


document.querySelectorAll(".promotion").forEach(btn => {
    btn.addEventListener("click", (e) => {
        clearTimeout(promoTimer);
        const id = e.currentTarget.id;
        last_move.promotedPiece = id === "knight" ? "N" : id[0].toUpperCase();
        const color = pieces[last_move.promotionSquare].includes("white") ? "white" : "black";
        pieces[last_move.promotionSquare] = `Pieces/${id}-${color}.svg`;
        container.classList.add("hidden");
        promoPromise();
    });
});

function is_en_passant(color, index) {
    let toIdxList = color === "white" ? [24, 25, 26, 27, 28, 29, 30, 31] : [32, 33, 34, 35, 36, 37, 38, 39];
    let fromIdxList = color === "white" ? [8, 9, 10, 11, 12, 13, 14, 15] : [48, 49, 50, 51, 52, 53, 54, 55];
    let from = last_move.from;
    let to = last_move.to;
    if (last_move.piece === "pawn" && last_move.color === (color === "white" ? "black" : "white") && toIdxList.includes(index) && fromIdxList.includes(from) && toIdxList.includes(to)) {
        let col = (index % 8) + 1;
        if ((col === 1 && from === (color === "white" ? 9 : 49)) || (col === 8 && from === (color === "white" ? 14 : 54)) || (col < 8 && col > 1 && (color === "white" ? [index - 17, index - 15] : [index + 17, index + 15]).includes(from))) return true;
    }
    return false;
}

function castle_update() {
    if (pieces[63] !== "Pieces/rook-white.svg") w_s_c_right = false;
    if (pieces[56] !== "Pieces/rook-white.svg") w_l_c_right = false;
    if (pieces[60] !== "Pieces/king-white.svg") {
        w_s_c_right = false;
        w_l_c_right = false;
    }
    if (pieces[7] !== "Pieces/rook-black.svg") b_s_c_right = false;
    if (pieces[0] !== "Pieces/rook-black.svg") b_l_c_right = false;
    if (pieces[4] !== "Pieces/king-black.svg") {
        b_s_c_right = false;
        b_l_c_right = false;
    }
}

function attackedSquares(pieces, whiteTurn) {
    const opponent = whiteTurn ? "black" : "white"
    let attacked_squares = [];
    let pos = [[], [], [], [], [], []]; // pawn, knight, bishop, rook, queen, king
    pieces.forEach((p, i) => {
        if (p == `Pieces/pawn-${opponent}.svg`) pos[0].push(i);
        else if (p == `Pieces/knight-${opponent}.svg`) pos[1].push(i);
        else if (p == `Pieces/bishop-${opponent}.svg`) pos[2].push(i);
        else if (p == `Pieces/rook-${opponent}.svg`) pos[3].push(i);
        else if (p == `Pieces/queen-${opponent}.svg`) pos[4].push(i);
        else if (p == `Pieces/king-${opponent}.svg`) pos[5].push(i);
    })
    for (let j = 0; j < 6; j++) {
        for (let k = 0; k < pos[j].length; k++) {
            let move = j === 1 ? knight_move(pos[j][k]).map(m => [m]) : j === 2 ? bishop_move(pos[j][k]) : j === 3 ? rook_move(pos[j][k]) : j === 4 ? queen_move(pos[j][k]) : j === 5 ? king_move(pos[j][k]).map(m => [m]) : null;
            if (j === 0) {
                let pmove = pawn_move(whiteTurn ? "black" : "white", pos[j][k]);
                for (let m = 0; m < pmove[1].length; m++) {
                    attacked_squares.push(pmove[1][m]);
                }
            }
            else {
                for (let m = 0; m < move.length; m++) {
                    for (let n = 0; n < move[m].length; n++) {
                        if (pieces[move[m][n]] == "") {
                            attacked_squares.push(move[m][n]);
                        } else {
                            attacked_squares.push(move[m][n]);
                            break;
                        }
                    }
                }
            }
        }
    }
    attacked_squares = [...new Set(attacked_squares)];
    return attacked_squares;
}

function isCheck() {
    return attacked_Squares.includes(pieces.indexOf(`Pieces/king-${whiteTurn ? "white" : "black"}.svg`));
}

function isLegalPos(pieces, whiteTurn) {
    return !attackedSquares(pieces, !whiteTurn).includes(pieces.indexOf(`Pieces/king-${whiteTurn ? "black" : "white"}.svg`));
}

function hasMoves(whiteTurn) {
    let color = whiteTurn ? "white" : "black";
    let tem = myColor;
    for (let i = 0; i < 64; i++) {
        if (!pieces[i].includes(color)) continue;
        let s = square[i];
        removeClass();
        myColor = null;
        s.click();
        if (document.querySelector(".highlight")) {
            removeClass();
            myColor = tem;
            return true;
        }
    }
    removeClass();
    myColor = tem;
    return false;
}

function checkGameOver() {
    if (hasMoves(whiteTurn)) {
        if (isThreeFold() || isFiftyMoveRule() || isInsufficientMaterial()) showWinnerPopup();
        else return;
        who.innerText = "Draw!";
        how.innerText = isThreeFold() ? "by 3 FOLD REPETITION" : isFiftyMoveRule() ? "by 50 MOVE RULE" : isInsufficientMaterial() ? "by INSUFFICIENT MATERIAL" : "";
        no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
        socket.emit("deleteRoom", socket.id);
    }
    else {
        let check = isCheck();
        showWinnerPopup();
        who.innerText = check ? (myColor ? ((myColor === "white") === !whiteTurn ? "YOU WON!" : "YOU LOST!") : (whiteTurn ? "BLACK won!" : "WHITE won!")) : "Draw!";
        how.innerText = check ? "by CHECKMATE" : "By STALEMATE";
        no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
        socket.emit("deleteRoom", socket.id);
    }
}

function showWinnerPopup() {
    winOverlay.classList.add('active');
}

function hideWinnerPopup() {
    pieces = [...startPos]
    winOverlay.classList.remove('active');
    removeClass();
    storedPositions.length = 0;
    container.classList.add("hidden");
    clearTimeout(promoTimer);
    storedMoves.length = 0;
    render(pieces);
    lastPosition.length = 0;
    whiteTurn = true;
    w_s_c_right = w_l_c_right = b_s_c_right = b_l_c_right = true;
    storedCaslingRights.length = 0;
    storedCaslingRights.push([w_s_c_right, w_l_c_right, b_s_c_right, b_l_c_right]);
    attacked_Squares = attackedSquares(pieces, whiteTurn);
    last_move = {};
    storedNotations.length = 0;
    currentMoveNotation = "";
    document.querySelector(".notations").innerHTML = "";
    moveCount = 1;
    resetExtraInfo();
    document.querySelectorAll(".last-move-highlight").forEach(h => h.classList.remove("last-move-highlight"));
}

function resetExtraInfo() {
    roomInfoEl.hidden = true;
    notations.style.height = "70%";
    createRoomBtn.hidden = false;
    createRoomBtn.disabled = false;
    joinRoomBtn.hidden = false;
    joinRoomBtn.disabled = false;
    undoBtn.hidden = true;
    resignBtn.hidden = true;
    resetBtn.hidden = true;
    startMatchBtn.hidden = true;
    board.classList.add("white-turn");
    myColor = null;
    allowed = true;
    socket.emit("deleteRoom", socket.id);
    document.querySelector(".flip")?.classList.remove("flip");
}

function resign() {
    socket.emit('resign', myColor, socket.id);
}

socket.on("resined", (color) => {
    showWinnerPopup();
    who.innerText = `YOU ${color === myColor ? "LOST" : "WON"}!`;
    how.innerText = "By RESIGNATION";
    no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
});

function flip() {
    board.classList.toggle("flip");
}

function reset() {
    hideWinnerPopup();
}

function exit() {
    resetExtraInfo();
    exitBtn.hidden = true;
}

// Not needed for online games
function undo() {
    if (storedMoves.length === 0) return;
    pieces = [...storedPositions[storedPositions.length - 2]];
    whiteTurn = !whiteTurn;
    storedPositions.pop();
    storedPositions.pop();
    storedMoves.pop();
    render(pieces);
    attacked_Squares = attackedSquares(pieces, whiteTurn)
    markCheck();
    lastPosition = storedPositions[storedPositions.length - 1];
    if (storedMoves.length !== 0) {
        last_move = {
            piece: storedMoves[storedMoves.length - 1][0],
            color: storedMoves[storedMoves.length - 1][1],
            from: storedMoves[storedMoves.length - 1][2],
            to: storedMoves[storedMoves.length - 1][3],
            capture: storedMoves[storedMoves.length - 1][4]
        }
    }
    else last_move = {};
    notations.lastChild.remove();
    if (whiteTurn) {
        notations.lastChild.remove();
    }
    else moveCount--;
    notations.lastChild?.classList.add("recent");
    storedNotations.pop()
    storedCaslingRights.pop();
    w_s_c_right = storedCaslingRights[storedCaslingRights.length - 1][0];
    w_l_c_right = storedCaslingRights[storedCaslingRights.length - 1][1];
    b_s_c_right = storedCaslingRights[storedCaslingRights.length - 1][2];
    b_l_c_right = storedCaslingRights[storedCaslingRights.length - 1][3];
    removeClass();
    clearTimeout(promoTimer);
    document.querySelectorAll(".last-move-highlight").forEach(h => h.classList.remove("last-move-highlight"));
    if (last_move.length !== 0) {
        square[last_move.from].classList.add("last-move-highlight");
        square[last_move.to].classList.add("last-move-highlight");
    }
}

function moveNotation(last_move) {
    let piece = last_move.piece;
    let from = last_move.from;
    let to = last_move.to;
    let moveNot = "";
    const file = { 1: "a", 2: "b", 3: "c", 4: "d", 5: "e", 6: "f", 7: "g", 8: "h" };
    let move = piece === "knight" ? knight_move(to).map(m => [m]) : piece === "bishop" ? bishop_move(to) : piece === "rook" ? rook_move(to) : piece === "queen" ? queen_move(to) : null;
    if (piece === "pawn") {
        if ((Math.max(from, to) - Math.min(from, to)) % 8 == 0) {
            moveNot += `${square[to].id}`;
        } else {
            let f = square[from].id.slice(0, 1);
            let l = square[to].id;
            moveNot += `${f}x${l}`;
        }
        if (last_move.piece == "pawn" && ([0, 1, 2, 3, 4, 5, 6, 7].includes(to) || [56, 57, 58, 59, 60, 61, 62, 63].includes(to))) {
            moveNot += `=${last_move.promotedPiece}`;
        }
    }
    else if (piece === "king") {
        if (from + 2 == to) {
            moveNot = "O-O";
        } else if (from - 2 == to) {
            moveNot = "O-O-O";
        } else {
            moveNot += "K";
            if (last_move.capture) {
                moveNot += "x";
            }
            moveNot += `${square[to].id}`;
        }
    }
    else {
        moveNot += piece === "knight" ? "N" : piece[0].toUpperCase();
        let dupPieces = [];
        let oppColor = !whiteTurn ? "black" : "white";
        for (let i = 0; i < move.length; i++) {
            for (let j = 0; j < move[i].length; j++) {
                if (move[i][j] === from) break;
                if (pieces[move[i][j]] == "") continue;
                else {
                    if (pieces[move[i][j]].includes(`${oppColor}`)) break;
                    else {
                        if (!pieces[move[i][j]].includes(piece)) break;
                        else {
                            dupPieces.push(move[i][j]);
                            break;
                        }
                    }
                }
            }
        }
        let fromRow = Math.floor(from / 8) + 1;
        let fromCol = (from % 8) + 1;
        if (dupPieces.length !== 0) {
            let rows = [];
            let cols = [];
            for (let i = 0; i < dupPieces.length; i++) {
                let row = Math.floor(dupPieces[i] / 8) + 1;
                let col = (dupPieces[i] % 8) + 1;
                rows.push(row);
                cols.push(col);
            }
            if (!cols.includes(fromCol)) {
                moveNot += `${file[fromCol]}`;
            } else if (!rows.includes(fromRow)) {
                moveNot += `${9 - fromRow}`;
            } else {
                moveNot += `${square[from].id}`;
            }
        }
        if (last_move.capture) {
            moveNot += "x";
        }
        moveNot += `${square[to].id}`;
    }
    if (isCheck()) {
        if (hasMoves(whiteTurn)) {
            moveNot += "+";
        } else {
            moveNot += "#";
        }
    }
    return moveNot;
}

function appendNotation() {
    currentMoveNotation = moveNotation(last_move);
    storedNotations.push(currentMoveNotation);
    document.querySelector(".recent")?.classList.remove("recent");
    if (last_move.color === "white") {
        let num = document.createElement("span");
        num.classList.add("num");
        num.innerText = `${moveCount}.`;
        notations.appendChild(num);
    }
    let span = document.createElement("span");
    span.innerText = currentMoveNotation;
    span.classList.add("recent");
    notations.appendChild(span);
    notations.scrollTop = notations.scrollHeight;
}

function mostRepeated(arr) {
    let max = 0;
    for (let i = 0; i < arr.length; i++) {
        let count = 0;
        for (let j = 0; j < arr.length; j++) {
            if (arr[j] === arr[i]) count++;
        }
        if (count > max) {
            max = count;
        }
    }
    return max;
}

function isThreeFold() {
    const times = mostRepeated(storedPositions.map(p => p.join(",")));
    return times >= 3;
}

function isFiftyMoveRule() {
    if (storedMoves.length < 100) return false;
    for (let i = 1; i <= 100; i++) {
        if (storedMoves[storedMoves.length - i][0] === "pawn" || storedMoves[storedMoves.length - i][4]) return false;
    }
    return true;
}

function isInsufficientMaterial() {
    const pieceCount = count(pieces);
    if (pieceCount === 2) return true;
    else if (pieceCount === 3) {
        const minorPieces = pieces.filter(p => p.includes("knight") || p.includes("bishop"));
        if (minorPieces.length === 1) return true;
    }
    else if (pieceCount === 4) {
        const minorPieces = pieces.filter(p => p.includes("knight"));
        if (minorPieces.length === 2) return true;
    }
    return false;
}

function createRoom() {
    let choiceColor;
    const roomId = prompt("Create a Room ID:");
    if (!roomId) return;
    const choice = prompt("Enter choiceColor (white: w, black: b, random: r, default: white)");
    if (choice === "r") choiceColor = Math.random() < 0.5 ? "white" : "black";
    else if (choice === "w") choiceColor = "white";
    else if (choice === "b") choiceColor = "black";
    else choiceColor = "white";
    socket.emit("createRoom", roomId, choiceColor);
}

socket.on("roomAlreadyExist", () => {
    alert("Room already exists, try again...")
});

socket.on("appendInfo", (roomId, choiceColor) => {
    myColor = choiceColor;
    if (myColor === "black") flip();
    allowed = false;
    resetBtn.hidden = true;
    resignBtn.hidden = false;
    resignBtn.disabled = true;
    createRoomBtn.hidden = true;
    joinRoomBtn.hidden = true;
    startMatchBtn.hidden = true;
    undoBtn.hidden = true;
    exitBtn.hidden = false;
    notations.style.height = "50%";
    roomInfoEl.hidden = false;
    roomIdEl.textContent = roomId;
    if (choiceColor === "white") {
        whitePlayerEl.innerHTML = `${socket.id} <span style="color:yellow;">(YOU)</span>`;
        blackPlayerEl.textContent = "waiting...";
    }
    else {
        blackPlayerEl.innerHTML = `${socket.id} <span style="color:yellow;">(YOU)</span>`;
        whitePlayerEl.textContent = "waiting...";
    }
});

function joinRoom() {
    const enteredRoomId = prompt("Enter the Room ID to Join:");
    socket.emit("joinRoom", enteredRoomId);
}

socket.on("roomNotFound", () => {
    alert("Room doesn\'t exist");
});

socket.on("maxPlayerReached", () => {
    alert("Unable to join, Max players reached");
});

socket.on("appendJoinInfo", player => {
    if (blackPlayerEl.textContent.includes("waiting")) {
        blackPlayerEl.textContent = player;
    }
    else {
        whitePlayerEl.textContent = player;
    }
    allowed = true;
    resignBtn.disabled = false;
    exitBtn.hidden = true;
    socket.emit("infoHtml", roomInfoEl.innerHTML)
});

socket.on("sentHtml", html => {
    notations.style.height = "50%";
    roomInfoEl.hidden = false;
    createRoomBtn.hidden = true;
    joinRoomBtn.hidden = true;
    startMatchBtn.hidden = true;
    undoBtn.hidden = true;
    resetBtn.hidden = true;
    resignBtn.hidden = false;
    resignBtn.disabled = false;
    roomInfoEl.innerHTML = html;
    let white = document.querySelector("#white-player");
    let black = document.querySelector("#black-player");
    if (white.textContent.includes("(YOU)")) {
        white.textContent = white.textContent.split(" ")[0];
        black.innerHTML += `<span style="color:yellow;"> (YOU)</span>`;
        myColor = "black";
        flip();
    }
    else if (black.textContent.includes("(YOU)")) {
        black.textContent = black.textContent.split(" ")[0];
        white.innerHTML += `<span style="color:yellow;"> (YOU)</span>`;
        myColor = "white";
    }
});

socket.on("opponentDisconnected", () => {
    showWinnerPopup();
    who.innerText = "YOU WON!";
    how.innerText = "Opponent Disconnected";
    no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
});

const board = document.querySelector(".board");
const square = Array.from(document.getElementsByClassName("square")); // array of 64 squares
const container = document.querySelector(".promotion-container");
const winOverlay = document.getElementById('winner-overlay');
const who = document.querySelector("#who"); // white or black or draw
const how = document.querySelector("#how"); // by checkmate, by stalemate, .....
const no_of_moves = document.querySelector("#moves");
const closeBtn = document.getElementById('close-popup-btn');
const createRoomBtn = document.querySelector("#create-room");
const resignBtn = document.querySelector("#resign");
resignBtn.hidden = true;
const resetBtn = document.querySelector("#reset");
const undoBtn = document.querySelector("#undo");
const flipBtn = document.querySelector("#flip");
const exitBtn = document.querySelector("#exit");
exitBtn.hidden = true;
const joinRoomBtn = document.querySelector("#join-room");
const startMatchBtn = document.getElementById("start-match-making");
const notations = document.querySelector(".notations");
const roomInfoEl = document.querySelector(".room-info");
const roomIdEl = document.querySelector("#room-id");
const whitePlayerEl = document.querySelector("#white-player");
const blackPlayerEl = document.querySelector("#black-player");
const moveSound = new Audio("Pieces/movesound.mp3");
const startPos = [ // starting configuration of pieces
    "Pieces/rook-black.svg", "Pieces/knight-black.svg", "Pieces/bishop-black.svg", "Pieces/queen-black.svg", "Pieces/king-black.svg", "Pieces/bishop-black.svg", "Pieces/knight-black.svg", "Pieces/rook-black.svg",
    "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg", "Pieces/pawn-black.svg",
    "", "", "", "", "", "", "", "",
    "", "", "", "", "", "", "", "",
    "", "", "", "", "", "", "", "",
    "", "", "", "", "", "", "", "",
    "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg", "Pieces/pawn-white.svg",
    "Pieces/rook-white.svg", "Pieces/knight-white.svg", "Pieces/bishop-white.svg", "Pieces/queen-white.svg", "Pieces/king-white.svg", "Pieces/bishop-white.svg", "Pieces/knight-white.svg", "Pieces/rook-white.svg"
];
const storedMoves = []; // stores every last move
const storedPositions = []; // stores all positions
const storedNotations = []; // stores all notations
const count = arr => arr.filter(p => p !== "").length;
let w_s_c_right = true;
let w_l_c_right = true;
let b_s_c_right = true;
let b_l_c_right = true;
let storedCaslingRights = [[w_s_c_right, w_l_c_right, b_s_c_right, b_l_c_right]];
let infos = new Object();
let promoTimer;
let promoPromise;
let moveCount = 1; // counts the no. of moves
let whiteTurn = true; // true -> white's turn | false -> black's turn
let myColor = null;
let pieces = [...startPos]; // stores the current position of the pieces
let lastPosition = [];
let last_move = new Object(); // piece, color, from, to, capture, promotionSquare, promotedPiece
let currentMoveNotation;
let attacked_Squares = []; // stores those squares which are currently attacked by current turn's opponent 
let ownMove = true;
let allowed = true;
render(pieces);

function removeClass() {
    document.querySelector(".selected")?.classList.remove("selected");
    document.querySelectorAll(".highlight, .enPassant, .short_castle, .long_castle").forEach(h => {
        h.classList.remove("highlight", "enPassant", "short_castle", "long_castle");
    });
}

function assignLastMove(selected, i) {
    last_move.piece = `${selected.querySelector("img").getAttribute("src")}`.split("/")[1].split(".")[0].split("-")[0];
    last_move.color = `${selected.querySelector("img").getAttribute("src")}`.split("/")[1].split(".")[0].split("-")[1];
    last_move.from = square.indexOf(selected);
    last_move.to = i;
    last_move.capture = count(pieces) < count(lastPosition); // true or false
    last_move.promotionSquare = -1;
    last_move.promotedPiece = null;
}

function markCheck() {
    if (isCheck()) {
        let color = whiteTurn ? "white" : "black";
        square[pieces.indexOf(`Pieces/king-${color}.svg`)].classList.add("check");
    }
}

function render(pieces) { // places the pieces into the board from 'pieces' array
    whiteTurn ? board.classList.add("white-turn") : board.classList.remove("white-turn");
    if (storedMoves.length === 0) {
        undoBtn.hidden = true;
        resignBtn.hidden = true;
        resetBtn.hidden = true;
        if (!myColor) {
            createRoomBtn.hidden = false;
            joinRoomBtn.hidden = false;
            startMatchBtn.hidden = false;
        }
    }
    else {
        if(!myColor) {
            undoBtn.hidden = false;
            resetBtn.hidden = false;
        }
        startMatchBtn.hidden = true;
        createRoomBtn.hidden = true;
        joinRoomBtn.hidden = true;
    }
    storedPositions.push([...pieces]);
    document.querySelector(".check")?.classList.remove("check");
    square.forEach((s, i) => {
        s.innerHTML = "";
        if (pieces[i] !== "") {
            let img = document.createElement("img");
            img.src = pieces[i];
            img.classList.add("piece");
            s.appendChild(img);
        }
    });
}

async function update() {
    castle_update();
    await checkPromotion();
    storedMoves.push([last_move.piece, last_move.color, last_move.from, last_move.to, last_move.capture, last_move.promotionSquare, last_move.promotedPiece]);
    infos.pieces = pieces;
    infos.lastMove = last_move;
    whiteTurn = !whiteTurn;
    if (whiteTurn) moveCount++;
    document.querySelectorAll(".last-move-highlight").forEach(sq => sq.classList.remove("last-move-highlight"));
    render(pieces);
    moveSound.play();
    square[last_move.from].classList.add("last-move-highlight");
    square[last_move.to].classList.add("last-move-highlight");
    attacked_Squares = attackedSquares(pieces, whiteTurn); // it calculates the attacked squares of !whiteTurn
    if (last_move.piece) appendNotation();
    storedCaslingRights.push([w_s_c_right, w_l_c_right, b_s_c_right, b_l_c_right]);
    markCheck();
    if (ownMove) socket.emit("move", infos);
    else ownMove = true;
    checkGameOver();
}

square.forEach((s, i) => {
    s.addEventListener("click", () => {
        if ((myColor === null || (whiteTurn === (myColor === "white"))) && allowed) {
            lastPosition = [...pieces];
            const selected = document.querySelector(".selected");
            if (selected) {
                if (s === selected) return removeClass();
                if (!s.classList.contains("highlight")) {
                    removeClass();
                    return s.click();
                }
                const from = square.indexOf(selected);
                const src = selected.querySelector("img").getAttribute("src");
                if (s.classList.contains("enPassant")) pieces[src.includes("white") ? i + 8 : i - 8] = "";
                if (s.classList.contains("short_castle")) { pieces[i - 1] = pieces[i + 1]; pieces[i + 1] = ""; } // move the rook
                if (s.classList.contains("long_castle")) { pieces[i + 1] = pieces[i - 2]; pieces[i - 2] = ""; }   // move the rook
                pieces[from] = "";
                pieces[i] = src;
                assignLastMove(selected, i);
                removeClass();
                update();
                return;
            }
            else {
                if (pieces[i] !== "") {
                    if (pieces[i].includes(whiteTurn ? "white" : "black")) {
                        s.classList.add("selected");
                    }
                    let isWhite = pieces[i].includes("white");
                    let piece = pieces[i].split("/")[1].split("-")[0];
                    let move = piece === "knight" ? knight_move(i).map(m => [m]) : piece === "bishop" ? bishop_move(i) : piece === "rook" ? rook_move(i) : piece === "queen" ? queen_move(i) : piece === "king" ? king_move(i).map(m => [m]) : null;

                    if (piece !== "pawn") {
                        if (whiteTurn === isWhite) {
                            for (let j of move) {
                                for (let k of j) {
                                    if (pieces[k].includes(whiteTurn ? "white" : "black")) break;
                                    if (pieces[k].includes(!whiteTurn ? "white" : "black")) {
                                        square[k].classList.add("highlight");
                                        break;
                                    }
                                    square[k].classList.add("highlight");
                                }
                            }
                            if (piece === "king") {
                                if (pieces[i + 1] === "" && pieces[i + 2] === "" && (whiteTurn ? w_s_c_right : b_s_c_right) && !isCheck() && !attacked_Squares.includes(i + 1) && !attacked_Squares.includes(i + 2)) {
                                    square[i + 2].classList.add("highlight");
                                    square[i + 2].classList.add("short_castle");
                                }
                                if (pieces[i - 1] === "" && pieces[i - 2] === "" && pieces[i - 3] === "" && (whiteTurn ? w_l_c_right : b_l_c_right) && !isCheck() && !attacked_Squares.includes(i - 1) && !attacked_Squares.includes(i - 2)) {
                                    square[i - 2].classList.add("highlight");
                                    square[i - 2].classList.add("long_castle");
                                }
                            }
                        }
                    }
                    else {
                        if (whiteTurn === isWhite) {
                            let pmove = pawn_move(whiteTurn ? "white" : "black", i);
                            for (let k of pmove[0]) {
                                if (pieces[k] !== "") break;
                                square[k].classList.add("highlight");
                            }
                            for (let k of pmove[1]) {
                                if (pieces[k].includes(whiteTurn ? "black" : "white")) square[k].classList.add("highlight");
                            }
                            if (is_en_passant(whiteTurn ? "white" : "black", i)) {
                                let enSquare = whiteTurn ? last_move.from + 8 : last_move.from - 8;
                                square[enSquare].classList.add("highlight");
                                square[enSquare].classList.add("enPassant");
                            }
                        }
                    }
                }
                removeIllegalHighlights();
            }
        }
    }
    );
});

function removeIllegalHighlights() {
    document.querySelectorAll(".highlight").forEach(h => {
        let tempPos = [...pieces];
        let to = square.indexOf(h);
        let from = square.indexOf(document.querySelector(".selected"));
        tempPos[to] = tempPos[from];
        tempPos[from] = "";
        if (h.classList.contains("enPassant")) tempPos[whiteTurn ? to + 8 : to - 8] = "";
        if (!isLegalPos(tempPos, !whiteTurn)) h.classList.remove("highlight", "enPassant");
    })
}

const KNIGHT_OFFSETS = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
];

const KING_OFFSETS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
];

const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [0, -1], [0, 1], [1, 0]];

const onBoard = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function stepMoves(index, offsets) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    const pmove = [];
    for (const [dr, dc] of offsets) {
        const r = row + dr;
        const c = col + dc;
        if (onBoard(r, c)) pmove.push(r * 8 + c);
    }
    return pmove;
}

function slideMoves(index, dirs) {
    const row = Math.floor(index / 8);
    const col = index % 8;
    return dirs.map(([dr, dc]) => {
        const line = [];
        let r = row + dr;
        let c = col + dc;
        while (onBoard(r, c)) {
            line.push(r * 8 + c);
            r += dr;
            c += dc;
        }
        return line;
    });
}

const knight_move = (index) => stepMoves(index, KNIGHT_OFFSETS);
const king_move = (index) => stepMoves(index, KING_OFFSETS);
const bishop_move = (index) => slideMoves(index, BISHOP_DIRS);
const rook_move = (index) => slideMoves(index, ROOK_DIRS);
const queen_move = (index) => [...bishop_move(index), ...rook_move(index)];

function pawn_move(color, index) {
    let col = (index % 8) + 1;
    let pindex = [[], []];
    const start_index = color === "white" ? [48, 49, 50, 51, 52, 53, 54, 55] : [8, 9, 10, 11, 12, 13, 14, 15];
    if (start_index.includes(index)) {
        pindex[0].push(...(color === "white" ? [index - 8, index - 16] : [index + 8, index + 16]));
    } else {
        pindex[0].push(color === "white" ? index - 8 : index + 8);
    }
    if (col == 1) {
        pindex[1].push(color === "white" ? index - 7 : index + 9);
    } else if (col == 8) {
        pindex[1].push(color === "white" ? index - 9 : index + 7);
    } else {
        pindex[1].push(...(color === "white" ? [index - 9, index - 7] : [index + 9, index + 7]));
    }
    return pindex;
}

function checkPromotion() {
    const i = pieces.findIndex((p, i) => p.includes("pawn") && (i < 8 || i > 55));
    if (i === -1) return;
    const color = pieces[i].includes("white") ? "white" : "black";
    last_move.promotionSquare = i;
    document.querySelectorAll(".promotion img").forEach(img => {
        img.src = `Pieces/${img.parentElement.id}-${color}.svg`;
    });
    container.classList.remove("hidden");
    clearTimeout(promoTimer);
    let p = new Promise(resolve => {
        promoPromise = resolve
    });
    promoTimer = setTimeout(() => {
        container.classList.add("hidden");
        last_move.promotedPiece = "Q";
        pieces[last_move.promotionSquare] = `Pieces/queen-${color}.svg`;
        promoPromise();
    }, 5000)
    return p;
}


document.querySelectorAll(".promotion").forEach(btn => {
    btn.addEventListener("click", (e) => {
        clearTimeout(promoTimer);
        const id = e.currentTarget.id;
        last_move.promotedPiece = id === "knight" ? "N" : id[0].toUpperCase();
        const color = pieces[last_move.promotionSquare].includes("white") ? "white" : "black";
        pieces[last_move.promotionSquare] = `Pieces/${id}-${color}.svg`;
        container.classList.add("hidden");
        promoPromise();
    });
});

function is_en_passant(color, index) {
    let toIdxList = color === "white" ? [24, 25, 26, 27, 28, 29, 30, 31] : [32, 33, 34, 35, 36, 37, 38, 39];
    let fromIdxList = color === "white" ? [8, 9, 10, 11, 12, 13, 14, 15] : [48, 49, 50, 51, 52, 53, 54, 55];
    let from = last_move.from;
    let to = last_move.to;
    if (last_move.piece === "pawn" && last_move.color === (color === "white" ? "black" : "white") && toIdxList.includes(index) && fromIdxList.includes(from) && toIdxList.includes(to)) {
        let col = (index % 8) + 1;
        if ((col === 1 && from === (color === "white" ? 9 : 49)) || (col === 8 && from === (color === "white" ? 14 : 54)) || (col < 8 && col > 1 && (color === "white" ? [index - 17, index - 15] : [index + 17, index + 15]).includes(from))) return true;
    }
    return false;
}

function castle_update() {
    if (pieces[63] !== "Pieces/rook-white.svg") w_s_c_right = false;
    if (pieces[56] !== "Pieces/rook-white.svg") w_l_c_right = false;
    if (pieces[60] !== "Pieces/king-white.svg") {
        w_s_c_right = false;
        w_l_c_right = false;
    }
    if (pieces[7] !== "Pieces/rook-black.svg") b_s_c_right = false;
    if (pieces[0] !== "Pieces/rook-black.svg") b_l_c_right = false;
    if (pieces[4] !== "Pieces/king-black.svg") {
        b_s_c_right = false;
        b_l_c_right = false;
    }
}

function attackedSquares(pieces, whiteTurn) {
    const opponent = whiteTurn ? "black" : "white"
    let attacked_squares = [];
    let pos = [[], [], [], [], [], []]; // pawn, knight, bishop, rook, queen, king
    pieces.forEach((p, i) => {
        if (p == `Pieces/pawn-${opponent}.svg`) pos[0].push(i);
        else if (p == `Pieces/knight-${opponent}.svg`) pos[1].push(i);
        else if (p == `Pieces/bishop-${opponent}.svg`) pos[2].push(i);
        else if (p == `Pieces/rook-${opponent}.svg`) pos[3].push(i);
        else if (p == `Pieces/queen-${opponent}.svg`) pos[4].push(i);
        else if (p == `Pieces/king-${opponent}.svg`) pos[5].push(i);
    })
    for (let j = 0; j < 6; j++) {
        for (let k = 0; k < pos[j].length; k++) {
            let move = j === 1 ? knight_move(pos[j][k]).map(m => [m]) : j === 2 ? bishop_move(pos[j][k]) : j === 3 ? rook_move(pos[j][k]) : j === 4 ? queen_move(pos[j][k]) : j === 5 ? king_move(pos[j][k]).map(m => [m]) : null;
            if (j === 0) {
                let pmove = pawn_move(whiteTurn ? "black" : "white", pos[j][k]);
                for (let m = 0; m < pmove[1].length; m++) {
                    attacked_squares.push(pmove[1][m]);
                }
            }
            else {
                for (let m = 0; m < move.length; m++) {
                    for (let n = 0; n < move[m].length; n++) {
                        if (pieces[move[m][n]] == "") {
                            attacked_squares.push(move[m][n]);
                        } else {
                            attacked_squares.push(move[m][n]);
                            break;
                        }
                    }
                }
            }
        }
    }
    attacked_squares = [...new Set(attacked_squares)];
    return attacked_squares;
}

function isCheck() {
    return attacked_Squares.includes(pieces.indexOf(`Pieces/king-${whiteTurn ? "white" : "black"}.svg`));
}

function isLegalPos(pieces, whiteTurn) {
    return !attackedSquares(pieces, !whiteTurn).includes(pieces.indexOf(`Pieces/king-${whiteTurn ? "black" : "white"}.svg`));
}

function hasMoves(whiteTurn) {
    let color = whiteTurn ? "white" : "black";
    let tem = myColor;
    for (let i = 0; i < 64; i++) {
        if (!pieces[i].includes(color)) continue;
        let s = square[i];
        removeClass();
        myColor = null;
        s.click();
        if (document.querySelector(".highlight")) {
            removeClass();
            myColor = tem;
            return true;
        }
    }
    removeClass();
    myColor = tem;
    return false;
}

function checkGameOver() {
    if (hasMoves(whiteTurn)) {
        if (isThreeFold() || isFiftyMoveRule() || isInsufficientMaterial()) showWinnerPopup();
        else return;
        who.innerText = "Draw!";
        how.innerText = isThreeFold() ? "by 3 FOLD REPETITION" : isFiftyMoveRule() ? "by 50 MOVE RULE" : isInsufficientMaterial() ? "by INSUFFICIENT MATERIAL" : "";
        no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
        socket.emit("deleteRoom", socket.id);
    }
    else {
        let check = isCheck();
        showWinnerPopup();
        who.innerText = check ? (myColor ? ((myColor === "white") === !whiteTurn ? "YOU WON!" : "YOU LOST!") : (whiteTurn ? "BLACK won!" : "WHITE won!")) : "Draw!";
        how.innerText = check ? "by CHECKMATE" : "By STALEMATE";
        no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
        socket.emit("deleteRoom", socket.id);
    }
}

function showWinnerPopup() {
    winOverlay.classList.add('active');
}

function hideWinnerPopup() {
    pieces = [...startPos]
    winOverlay.classList.remove('active');
    removeClass();
    storedPositions.length = 0;
    container.classList.add("hidden");
    clearTimeout(promoTimer);
    storedMoves.length = 0;
    render(pieces);
    lastPosition.length = 0;
    whiteTurn = true;
    w_s_c_right = w_l_c_right = b_s_c_right = b_l_c_right = true;
    storedCaslingRights.length = 0;
    storedCaslingRights.push([w_s_c_right, w_l_c_right, b_s_c_right, b_l_c_right]);
    attacked_Squares = attackedSquares(pieces, whiteTurn);
    last_move = {};
    storedNotations.length = 0;
    currentMoveNotation = "";
    document.querySelector(".notations").innerHTML = "";
    moveCount = 1;
    resetExtraInfo();
    document.querySelectorAll(".last-move-highlight").forEach(h => h.classList.remove("last-move-highlight"));
}

function resetExtraInfo() {
    roomInfoEl.hidden = true;
    notations.style.height = "70%";
    createRoomBtn.hidden = false;
    createRoomBtn.disabled = false;
    joinRoomBtn.hidden = false;
    joinRoomBtn.disabled = false;
    undoBtn.hidden = true;
    resignBtn.hidden = true;
    resetBtn.hidden = true;
    startMatchBtn.hidden = true;
    board.classList.add("white-turn");
    myColor = null;
    allowed = true;
    socket.emit("deleteRoom", socket.id);
    document.querySelector(".flip")?.classList.remove("flip");
}

function resign() {
    socket.emit('resign', myColor, socket.id);
}

socket.on("resined", (color) => {
    showWinnerPopup();
    who.innerText = `YOU ${color === myColor ? "LOST" : "WON"}!`;
    how.innerText = "By RESIGNATION";
    no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
});

function flip() {
    board.classList.toggle("flip");
}

function reset() {
    hideWinnerPopup();
}

function exit() {
    resetExtraInfo();
    exitBtn.hidden = true;
}

// Not needed for online games
function undo() {
    if (storedMoves.length === 0) return;
    pieces = [...storedPositions[storedPositions.length - 2]];
    whiteTurn = !whiteTurn;
    storedPositions.pop();
    storedPositions.pop();
    storedMoves.pop();
    render(pieces);
    attacked_Squares = attackedSquares(pieces, whiteTurn)
    markCheck();
    lastPosition = storedPositions[storedPositions.length - 1];
    if (storedMoves.length !== 0) {
        last_move = {
            piece: storedMoves[storedMoves.length - 1][0],
            color: storedMoves[storedMoves.length - 1][1],
            from: storedMoves[storedMoves.length - 1][2],
            to: storedMoves[storedMoves.length - 1][3],
            capture: storedMoves[storedMoves.length - 1][4]
        }
    }
    else last_move = {};
    notations.lastChild.remove();
    if (whiteTurn) {
        notations.lastChild.remove();
    }
    else moveCount--;
    notations.lastChild?.classList.add("recent");
    storedNotations.pop()
    storedCaslingRights.pop();
    w_s_c_right = storedCaslingRights[storedCaslingRights.length - 1][0];
    w_l_c_right = storedCaslingRights[storedCaslingRights.length - 1][1];
    b_s_c_right = storedCaslingRights[storedCaslingRights.length - 1][2];
    b_l_c_right = storedCaslingRights[storedCaslingRights.length - 1][3];
    removeClass();
    clearTimeout(promoTimer);
    document.querySelectorAll(".last-move-highlight").forEach(h => h.classList.remove("last-move-highlight"));
    if (last_move.length !== 0) {
        square[last_move.from].classList.add("last-move-highlight");
        square[last_move.to].classList.add("last-move-highlight");
    }
}

function moveNotation(last_move) {
    let piece = last_move.piece;
    let from = last_move.from;
    let to = last_move.to;
    let moveNot = "";
    const file = { 1: "a", 2: "b", 3: "c", 4: "d", 5: "e", 6: "f", 7: "g", 8: "h" };
    let move = piece === "knight" ? knight_move(to).map(m => [m]) : piece === "bishop" ? bishop_move(to) : piece === "rook" ? rook_move(to) : piece === "queen" ? queen_move(to) : null;
    if (piece === "pawn") {
        if ((Math.max(from, to) - Math.min(from, to)) % 8 == 0) {
            moveNot += `${square[to].id}`;
        } else {
            let f = square[from].id.slice(0, 1);
            let l = square[to].id;
            moveNot += `${f}x${l}`;
        }
        if (last_move.piece == "pawn" && ([0, 1, 2, 3, 4, 5, 6, 7].includes(to) || [56, 57, 58, 59, 60, 61, 62, 63].includes(to))) {
            moveNot += `=${last_move.promotedPiece}`;
        }
    }
    else if (piece === "king") {
        if (from + 2 == to) {
            moveNot = "O-O";
        } else if (from - 2 == to) {
            moveNot = "O-O-O";
        } else {
            moveNot += "K";
            if (last_move.capture) {
                moveNot += "x";
            }
            moveNot += `${square[to].id}`;
        }
    }
    else {
        moveNot += piece === "knight" ? "N" : piece[0].toUpperCase();
        let dupPieces = [];
        let oppColor = !whiteTurn ? "black" : "white";
        for (let i = 0; i < move.length; i++) {
            for (let j = 0; j < move[i].length; j++) {
                if (move[i][j] === from) break;
                if (pieces[move[i][j]] == "") continue;
                else {
                    if (pieces[move[i][j]].includes(`${oppColor}`)) break;
                    else {
                        if (!pieces[move[i][j]].includes(piece)) break;
                        else {
                            dupPieces.push(move[i][j]);
                            break;
                        }
                    }
                }
            }
        }
        let fromRow = Math.floor(from / 8) + 1;
        let fromCol = (from % 8) + 1;
        if (dupPieces.length !== 0) {
            let rows = [];
            let cols = [];
            for (let i = 0; i < dupPieces.length; i++) {
                let row = Math.floor(dupPieces[i] / 8) + 1;
                let col = (dupPieces[i] % 8) + 1;
                rows.push(row);
                cols.push(col);
            }
            if (!cols.includes(fromCol)) {
                moveNot += `${file[fromCol]}`;
            } else if (!rows.includes(fromRow)) {
                moveNot += `${9 - fromRow}`;
            } else {
                moveNot += `${square[from].id}`;
            }
        }
        if (last_move.capture) {
            moveNot += "x";
        }
        moveNot += `${square[to].id}`;
    }
    if (isCheck()) {
        if (hasMoves(whiteTurn)) {
            moveNot += "+";
        } else {
            moveNot += "#";
        }
    }
    return moveNot;
}

function appendNotation() {
    currentMoveNotation = moveNotation(last_move);
    storedNotations.push(currentMoveNotation);
    document.querySelector(".recent")?.classList.remove("recent");
    if (last_move.color === "white") {
        let num = document.createElement("span");
        num.classList.add("num");
        num.innerText = `${moveCount}.`;
        notations.appendChild(num);
    }
    let span = document.createElement("span");
    span.innerText = currentMoveNotation;
    span.classList.add("recent");
    notations.appendChild(span);
    notations.scrollTop = notations.scrollHeight;
}

function mostRepeated(arr) {
    let max = 0;
    for (let i = 0; i < arr.length; i++) {
        let count = 0;
        for (let j = 0; j < arr.length; j++) {
            if (arr[j] === arr[i]) count++;
        }
        if (count > max) {
            max = count;
        }
    }
    return max;
}

function isThreeFold() {
    const times = mostRepeated(storedPositions.map(p => p.join(",")));
    return times >= 3;
}

function isFiftyMoveRule() {
    if (storedMoves.length < 100) return false;
    for (let i = 1; i <= 100; i++) {
        if (storedMoves[storedMoves.length - i][0] === "pawn" || storedMoves[storedMoves.length - i][4]) return false;
    }
    return true;
}

function isInsufficientMaterial() {
    const pieceCount = count(pieces);
    if (pieceCount === 2) return true;
    else if (pieceCount === 3) {
        const minorPieces = pieces.filter(p => p.includes("knight") || p.includes("bishop"));
        if (minorPieces.length === 1) return true;
    }
    else if (pieceCount === 4) {
        const minorPieces = pieces.filter(p => p.includes("knight"));
        if (minorPieces.length === 2) return true;
    }
    return false;
}

function createRoom() {
    let choiceColor;
    const roomId = prompt("Create a Room ID:");
    if (!roomId) return;
    const choice = prompt("Enter choiceColor (white: w, black: b, random: r, default: white)");
    if (choice === "r") choiceColor = Math.random() < 0.5 ? "white" : "black";
    else if (choice === "w") choiceColor = "white";
    else if (choice === "b") choiceColor = "black";
    else choiceColor = "white";
    socket.emit("createRoom", roomId, choiceColor);
}

socket.on("roomAlreadyExist", () => {
    alert("Room already exists, try again...")
});

socket.on("appendInfo", (roomId, choiceColor) => {
    myColor = choiceColor;
    if (myColor === "black") flip();
    allowed = false;
    resetBtn.hidden = true;
    resignBtn.hidden = false;
    resignBtn.disabled = true;
    createRoomBtn.hidden = true;
    joinRoomBtn.hidden = true;
    startMatchBtn.hidden = true;
    undoBtn.hidden = true;
    exitBtn.hidden = false;
    notations.style.height = "50%";
    roomInfoEl.hidden = false;
    roomIdEl.textContent = roomId;
    if (choiceColor === "white") {
        whitePlayerEl.innerHTML = `${socket.id} <span style="color:yellow;">(YOU)</span>`;
        blackPlayerEl.textContent = "waiting...";
    }
    else {
        blackPlayerEl.innerHTML = `${socket.id} <span style="color:yellow;">(YOU)</span>`;
        whitePlayerEl.textContent = "waiting...";
    }
});

function joinRoom() {
    const enteredRoomId = prompt("Enter the Room ID to Join:");
    socket.emit("joinRoom", enteredRoomId);
}

socket.on("roomNotFound", () => {
    alert("Room doesn\'t exist");
});

socket.on("maxPlayerReached", () => {
    alert("Unable to join, Max players reached");
});

socket.on("appendJoinInfo", player => {
    if (blackPlayerEl.textContent.includes("waiting")) {
        blackPlayerEl.textContent = player;
    }
    else {
        whitePlayerEl.textContent = player;
    }
    allowed = true;
    resignBtn.disabled = false;
    exitBtn.hidden = true;
    socket.emit("infoHtml", roomInfoEl.innerHTML)
});

socket.on("sentHtml", html => {
    notations.style.height = "50%";
    roomInfoEl.hidden = false;
    createRoomBtn.hidden = true;
    joinRoomBtn.hidden = true;
    startMatchBtn.hidden = true;
    undoBtn.hidden = true;
    resetBtn.hidden = true;
    resignBtn.hidden = false;
    resignBtn.disabled = false;
    roomInfoEl.innerHTML = html;
    let white = document.querySelector("#white-player");
    let black = document.querySelector("#black-player");
    if (white.textContent.includes("(YOU)")) {
        white.textContent = white.textContent.split(" ")[0];
        black.innerHTML += `<span style="color:yellow;"> (YOU)</span>`;
        myColor = "black";
        flip();
    }
    else if (black.textContent.includes("(YOU)")) {
        black.textContent = black.textContent.split(" ")[0];
        white.innerHTML += `<span style="color:yellow;"> (YOU)</span>`;
        myColor = "white";
    }
});

socket.on("opponentDisconnected", () => {
    showWinnerPopup();
    who.innerText = "YOU WON!";
    how.innerText = "Opponent Disconnected";
    no_of_moves.innerText = Math.ceil(storedMoves.length / 2);
});
