<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AndlandOS v1.4</title>
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #000000;
    }
    canvas {
      display: block;
      width: 100vw;
      height: 100vh;
    }
    #wallpaperUploadInput {
      display: none;
    }
  </style>
</head>
<body>
  <canvas id="andlandScreen"></canvas>
  <input type="file" id="wallpaperUploadInput" accept="image/*,video/*,.gif" />
  <script>
const canvas = document.getElementById('andlandScreen');
const ctx = canvas.getContext('2d');

let taskbarY = window.innerHeight - 50;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    taskbarY = canvas.height - 50;
    if (typeof render === 'function') render();
}
window.addEventListener('resize', resizeCanvas);

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
taskbarY = canvas.height - 50;

let wallpaperVideoElement = null;
let wallpaperImageObj = null;

const wpFileInput = document.getElementById('wallpaperUploadInput');
if (wpFileInput) {
    wpFileInput.addEventListener('change', function(e) {
        let file = e.target.files[0];
        if (!file) return;

        let fileUrl = URL.createObjectURL(file);
        wallpaperVideoElement = null;
        wallpaperImageObj = null;

        if (file.type === 'image/gif' || file.type.startsWith('video/')) {
            wallpaperVideoElement = document.createElement('video');
            wallpaperVideoElement.src = fileUrl;
            wallpaperVideoElement.loop = true;
            wallpaperVideoElement.muted = true;
            wallpaperVideoElement.playsInline = true;
            wallpaperVideoElement.play().catch(err => console.log(err));

            wallpaperBg = "#0f0f12";
            saveUserWallpaper(fileUrl);
        } else {
            let reader = new FileReader();
            reader.onload = function(event) {
                let base64Data = event.target.result;
                wallpaperImageObj = new Image();
                wallpaperImageObj.src = base64Data;
                saveUserWallpaper(base64Data);
                render();
            };
            reader.readAsDataURL(file);
        }

        notificationText = "Wallpaper updated successfully!";
        showNotification = true;
        setTimeout(() => { showNotification = false; }, 4000);
        render();
    });
}

const defaultAccounts = [
    { user: "User", pass: "1234", theme: "#007aff" },
    { user: "Guest", pass: "", theme: "#ff453a" }
];

let accountsList = JSON.parse(localStorage.getItem('andland_accounts'));
if (!Array.isArray(accountsList) || accountsList.length === 0) {
    accountsList = defaultAccounts;
    localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
}

let selectedAccountIdx = parseInt(localStorage.getItem('andland_active_idx'), 10);
if (isNaN(selectedAccountIdx) || selectedAccountIdx < 0 || selectedAccountIdx >= accountsList.length) {
    selectedAccountIdx = 0;
}

let currentUsername = accountsList[selectedAccountIdx].user;
let currentPassword = accountsList[selectedAccountIdx].pass;
let currentThemeColor = accountsList[selectedAccountIdx].theme || "#007aff";

let currentPhase = "Booting";
let bootStep = 0;
let isSystemOn = true;
let typedPassword = "";
let loginError = false;

let changingUser = false;
let changingPass = false;
let addingNewAccount = false;
let inputBuffer = "";
let tempNewPass = "";
let regStep = 0;
let shutdownLineCount = 0;

let wallpaperBg = "#0f0f12";
let showEasterEggA = false;
let spinAngle = 0;

let volume = 50;
let notificationText = "AndlandOS v1.4 Initialized Successfully!";
let showNotification = true;
setTimeout(() => { showNotification = false; }, 4500);

let storeTab = "explore";
let availableStoreApps = [
    { id: "synth", name: "Retro Audio Synth", installed: false, downloading: false, progress: 0 },
    { id: "pixel", name: "Pixel Art Studio", installed: false, downloading: false, progress: 0 },
    { id: "snake", name: "AOS Arcade Snake", installed: false, downloading: false, progress: 0 }
];

let calcInput = "0";
let cmdInput = "";
let cmdLogs = ["AndlandOS v1.4 Kernel Active. Type 'help' for commands."];

const SNAKE_COLS = 18;
const SNAKE_ROWS = 14;
const SNAKE_CELL = 22;
let snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
let snakeDir = { x: 1, y: 0 };
let nextSnakeDir = { x: 1, y: 0 };
let snakeFood = { x: 13, y: 7 };
let snakeScore = 0;
let snakeGameOver = false;
let snakeTickCounter = 0;

const PIXEL_SIZE = 12;
const PIXEL_GRID_W = 24;
const PIXEL_GRID_H = 20;
let pixelGrid = Array.from({ length: PIXEL_GRID_H }, () => Array(PIXEL_GRID_W).fill(null));
let pixelSelectedColor = "#39ff14";
const pixelPalette = ["#39ff14", "#007aff", "#ff453a", "#ffcc00", "#af52de", "#00ffff", "#ffffff"];

let synthActiveNote = null;
let audioCtx = null;
const synthNotes = [
    { label: "C4", freq: 261.63 },
    { label: "D4", freq: 293.66 },
    { label: "E4", freq: 329.63 },
    { label: "F4", freq: 349.23 },
    { label: "G4", freq: 392.00 },
    { label: "A4", freq: 440.00 },
    { label: "B4", freq: 493.88 },
    { label: "C5", freq: 523.25 }
];

function playSynthTone(freq, label) {
    synthActiveNote = label;
    setTimeout(() => {
        if (synthActiveNote === label) {
            synthActiveNote = null;
            render();
        }
    }, 220);

    try {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioCtx = new AudioContextClass();
        }
        if (audioCtx) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            const volScale = Math.max(0.01, (volume / 100) * 0.25);
            gain.gain.setValueAtTime(volScale, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.28);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.28);
        }
    } catch (e) {}
}

function resetSnakeGame() {
    snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
    snakeDir = { x: 1, y: 0 };
    nextSnakeDir = { x: 1, y: 0 };
    snakeFood = { x: 13, y: 7 };
    snakeScore = 0;
    snakeGameOver = false;
    snakeTickCounter = 0;
}

function stepSnakeGame() {
    if (snakeGameOver) return;
    snakeDir = { ...nextSnakeDir };
    const head = { x: snake[0].x + snakeDir.x, y: snake[0].y + snakeDir.y };

    if (head.x < 0 || head.x >= SNAKE_COLS || head.y < 0 || head.y >= SNAKE_ROWS) {
        snakeGameOver = true;
        return;
    }

    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            snakeGameOver = true;
            return;
        }
    }

    snake.unshift(head);
    if (head.x === snakeFood.x && head.y === snakeFood.y) {
        snakeScore += 10;
        let validSpot = false;
        let candidate = { x: 0, y: 0 };
        while (!validSpot) {
            candidate.x = Math.floor(Math.random() * SNAKE_COLS);
            candidate.y = Math.floor(Math.random() * SNAKE_ROWS);
            validSpot = !snake.some(seg => seg.x === candidate.x && seg.y === candidate.y);
        }
        snakeFood = candidate;
    } else {
        snake.pop();
    }
}

function runConsoleCommand(rawCmd) {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;
    cmdLogs.push(`${currentUsername.toLowerCase()}@andlandos_core:~$ ${trimmed}`);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = (parts[1] || "").toLowerCase();

    if (cmd === "help") {
        cmdLogs.push("Commands: help, clear, whoami, date, theme <color>, neofetch, reboot");
    } else if (cmd === "clear") {
        cmdLogs = [];
    } else if (cmd === "whoami") {
        cmdLogs.push(`${currentUsername} (profile #${selectedAccountIdx + 1})`);
    } else if (cmd === "date") {
        cmdLogs.push(`${getFormattedDate()} - ${getFormattedTime()}`);
    } else if (cmd === "theme") {
        const matched = themes.find(t => t.name.toLowerCase() === arg);
        if (matched) {
            currentThemeColor = matched.color;
            accountsList[selectedAccountIdx].theme = currentThemeColor;
            localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
            cmdLogs.push(`Theme switched to ${matched.name}.`);
        } else {
            cmdLogs.push("Usage: theme <blue|red|yellow|green|purple>");
        }
    } else if (cmd === "neofetch") {
        cmdLogs.push("   /\\     OS: AndlandOS v1.4");
        cmdLogs.push("  /  \\    Host: Andland Web Virtual Machine");
        cmdLogs.push(` / /\\ \\   User: ${currentUsername}`);
        cmdLogs.push(`/_/  \\_\\  Shell: aos-sh 1.4`);
    } else if (cmd === "reboot") {
        cmdLogs.push("Rebooting AndlandOS...");
        stopWebcam();
        location.reload();
    } else {
        cmdLogs.push(`Unknown command '${cmd}'. Type 'help'.`);
    }

    if (cmdLogs.length > 14) {
        cmdLogs = cmdLogs.slice(cmdLogs.length - 14);
    }
}

let savedMedia = [];
let preloadedMedia = [];
let galleryScrollOffset = 0;
let zoomedMediaIdx = null;

function loadUserSessionData() {
    let userKey = currentUsername.toLowerCase();
    let mediaKey = 'andland_media_' + userKey;
    savedMedia = JSON.parse(localStorage.getItem(mediaKey)) || [];
    cacheMedia();

    availableStoreApps = [
        { id: "synth", name: "Retro Audio Synth", installed: false, downloading: false, progress: 0 },
        { id: "pixel", name: "Pixel Art Studio", installed: false, downloading: false, progress: 0 },
        { id: "snake", name: "AOS Arcade Snake", installed: false, downloading: false, progress: 0 }
    ];

    let storeKey = 'andland_store_' + userKey;
    let savedApps = localStorage.getItem(storeKey);
    if (savedApps) {
        try {
            let parsed = JSON.parse(savedApps);
            if (Array.isArray(parsed) && parsed.length > 0) {
                availableStoreApps = parsed.map(a => ({ ...a, downloading: false, progress: a.installed ? 100 : 0 }));
            }
        } catch (e) {}
    }

    let wpKey = 'andland_wallpaper_' + userKey;
    let savedWp = localStorage.getItem(wpKey);

    wallpaperVideoElement = null;
    wallpaperImageObj = null;

    if (savedWp) {
        if (savedWp.startsWith('blob:') || savedWp.startsWith('data:video') || savedWp.endsWith('.gif') || savedWp.includes('image/gif')) {
            wallpaperBg = "#0f0f12";
            wallpaperVideoElement = document.createElement('video');
            wallpaperVideoElement.src = savedWp;
            wallpaperVideoElement.loop = true;
            wallpaperVideoElement.muted = true;
            wallpaperVideoElement.playsInline = true;
            wallpaperVideoElement.play().catch(e => console.log(e));
        } else if (savedWp.startsWith('data:image')) {
            wallpaperBg = "#0f0f12";
            wallpaperImageObj = new Image();
            wallpaperImageObj.src = savedWp;
        } else {
            wallpaperBg = savedWp;
        }
    } else {
        wallpaperBg = "#0f0f12";
    }
}

function saveUserWallpaper(wpValue) {
    let userKey = currentUsername.toLowerCase();
    let wpKey = 'andland_wallpaper_' + userKey;
    localStorage.setItem(wpKey, wpValue);
}

function saveUserMedia() {
    let userKey = currentUsername.toLowerCase();
    localStorage.setItem(userKey, JSON.stringify(savedMedia));
    cacheMedia();
}

function saveStoreState() {
    let userKey = currentUsername.toLowerCase();
    localStorage.setItem('andland_store_' + userKey, JSON.stringify(availableStoreApps));
}

function cacheMedia() {
    preloadedMedia = savedMedia.map(item => {
        if (item.type === 'photo') {
            let img = new Image();
            img.src = item.data;
            return { type: 'photo', element: img };
        } else {
            let vid = document.createElement('video');
            vid.src = item.data;
            vid.muted = false;
            vid.loop = true;
            vid.playsInline = true;
            let thumb = new Image();
            if (item.poster) thumb.src = item.poster;
            return { type: 'video', element: vid, thumb: thumb };
        }
    });
}

let videoElement = document.createElement('video');
videoElement.autoplay = true;
videoElement.playsInline = true;
let cameraActive = false;
let cameraErrorMsg = "";
let isRecording = false;
let mediaRecorder;
let recordedChunks = [];
let flashEffect = false;
let currentRecordingPoster = "";

const bootLogs = [
    "[ OK ] Loading AndlandOS Bios Subsystems v1.4...",
    "[ OK ] Mounting Virtual Root Directories & Storage...",
    "[ OK ] Loading Multi-User Security & Unified Taskbar...",
    "[ OK ] Generating Tiled Desktop Profiles & App Grid...",
    "ANDLANDOS v1.4 STABLE KERNEL READY."
];

const shutdownLogs = [
    "System is closing...",
    "[ INFO ] Unmounting /dev/sda1 secure blocks...",
    "[ OK ] Terminating background system tasks...",
    "[ OK ] Stopping AndlandOS v1.4 core daemon grid...",
    "CRITICAL: CPU_0 core dump triggered.",
    "HEXADECIMAL DUMP: 0x00F3A1 -> 0xFF3302",
    "Registers: eax=00000003 ebx=f76b6000 ecx=00000000",
    "Stack Trace: [<c010714a>] init+0x1a/0x90",
    "Code: 89 e5 83 ec 08 57 55 53 e8 a1 fd ff ff",
    "Killing all remaining system processes... Halt.",
    "Powering down subsystem modules safely."
];

const themes = [
    { name: "Blue",   color: "#007aff" },
    { name: "Red",    color: "#ff453a" },
    { name: "Yellow", color: "#ffcc00" },
    { name: "Green",  color: "#34c759" },
    { name: "Purple", color: "#af52de" }
];

const wallpaperPresets = [
    { name: "Dark Void", color: "#0f0f12" },
    { name: "Navy Blue", color: "#0a192f" },
    { name: "Slate Gray", color: "#22272e" },
    { name: "Deep Purple", color: "#190c25" },
    { name: "Forest", color: "#0c2318" }
];

const icons = [
    { name: "Console",    x: 230, y: 110, w: 90, h: 80, iconColor: "#39ff14", app: "Terminal" },
    { name: "Settings",   x: 340, y: 110, w: 90, h: 80, iconColor: "#ffffff", app: "Settings" },
    { name: "Calculator", x: 450, y: 110, w: 90, h: 80, iconColor: "#ffcc00", app: "Calculator" },
    { name: "AOS Store",  x: 560, y: 110, w: 90, h: 80, iconColor: "#ff00ff", app: "Store" },
    { name: "Camera",     x: 230, y: 210, w: 90, h: 80, iconColor: "#00ffff", app: "Camera" },
    { name: "AOS Photos", x: 340, y: 210, w: 90, h: 80, iconColor: "#34c759", app: "Photos" },
    { name: "Browser",    x: 450, y: 210, w: 90, h: 80, iconColor: "#ffffff", app: "Browser" },
    { name: "Power Off",  x: 560, y: 210, w: 90, h: 80, iconColor: "#ff453a", app: "Shutdown" }
];

function drawText(text, size, color, x, y, bold) {
    ctx.fillStyle = color;
    ctx.font = (bold ? "bold " : "") + size + "px monospace";
    ctx.fillText(text, x, y);
}

function getFormattedTime() {
    let now = new Date();
    let hours = now.getHours();
    let minutes = now.getMinutes();
    let ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutes} ${ampm}`;
}

function getFormattedDate() {
    let now = new Date();
    return now.toDateString();
}

function getAccountCardPos(idx, cardX, cardY) {
    let col = idx % 4;
    let row = Math.floor(idx / 4);
    return {
        x: cardX + 40 + (col * 115),
        y: cardY + 310 + (row * 60)
    };
}

function switchUserSession(newIdx) {
    selectedAccountIdx = newIdx;
    localStorage.setItem('andland_active_idx', selectedAccountIdx);
    currentUsername = accountsList[selectedAccountIdx].user;
    currentPassword = accountsList[selectedAccountIdx].pass;
    currentThemeColor = accountsList[selectedAccountIdx].theme || "#007aff";
    typedPassword = "";
    loginError = false;
    zoomedMediaIdx = null;
    loadUserSessionData();
}

function startWebcam() {
    if (cameraActive) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        cameraErrorMsg = "Camera API Unavailable";
        render();
        return;
    }
    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then((stream) => {
            videoElement.srcObject = stream;
            videoElement.play().catch(() => {});
            cameraActive = true;
            cameraErrorMsg = "";
            try {
                mediaRecorder = new MediaRecorder(stream);
                recordedChunks = [];
                mediaRecorder.ondataavailable = (e) => {
                    if (e.data.size > 0) recordedChunks.push(e.data);
                };
                mediaRecorder.onstop = () => {
                    let blob = new Blob(recordedChunks, { type: 'video/webm' });
                    let videoUrl = URL.createObjectURL(blob);
                    savedMedia.push({ type: 'video', data: videoUrl, poster: currentRecordingPoster });
                    saveUserMedia();
                };
            } catch (err) {
                console.log("MediaRecorder not supported");
            }
            render();
        })
        .catch(() => {
            cameraErrorMsg = "Camera Permission Denied / Unavailable";
            cameraActive = false;
            render();
        });
}

function stopWebcam() {
    if (isRecording && mediaRecorder) {
        try { mediaRecorder.stop(); } catch (e) {}
        isRecording = false;
    }
    if (videoElement.srcObject) {
        let tracks = videoElement.srcObject.getTracks();
        tracks.forEach(track => track.stop());
        videoElement.srcObject = null;
        cameraActive = false;
    }
}

function evalMathExpression(expr) {
    const tokens = expr.replace(/\s+/g, '').match(/(\d+\.?\d*|[+\-*/()])/g);
    if (!tokens) return "Error";

    const prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
    const output = [];
    const ops = [];

    for (let i = 0; i < tokens.length; i++) {
        const tok = tokens[i];
        if (/^\d+\.?\d*$/.test(tok)) {
            output.push(parseFloat(tok));
        } else if (tok === '(') {
            ops.push(tok);
        } else if (tok === ')') {
            while (ops.length && ops[ops.length - 1] !== '(') {
                output.push(ops.pop());
            }
            if (!ops.length) return "Error";
            ops.pop();
        } else if (prec[tok]) {
            while (
                ops.length &&
                ops[ops.length - 1] !== '(' &&
                prec[ops[ops.length - 1]] >= prec[tok]
            ) {
                output.push(ops.pop());
            }
            ops.push(tok);
        } else {
            return "Error";
        }
    }

    while (ops.length) {
        const top = ops.pop();
        if (top === '(') return "Error";
        output.push(top);
    }

    const stack = [];
    for (let i = 0; i < output.length; i++) {
        const item = output[i];
        if (typeof item === 'number') {
            stack.push(item);
        } else {
            if (stack.length < 2) return "Error";
            const b = stack.pop();
            const a = stack.pop();
            if (item === '+') stack.push(a + b);
            else if (item === '-') stack.push(a - b);
            else if (item === '*') stack.push(a * b);
            else if (item === '/') {
                if (b === 0) return "Error";
                stack.push(a / b);
            }
        }
    }

    if (stack.length !== 1 || !isFinite(stack[0])) return "Error";
    return Number(stack[0].toFixed(8)).toString();
}

function render() {
    if (!isSystemOn) {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return;
    }

    if (currentPhase === "Booting") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i <= bootStep; i++) {
            drawText(bootLogs[i], 15, "#39ff14", 50, 90 + (i * 35), false);
        }
        ctx.fillStyle = currentThemeColor;
        ctx.fillRect(50, 480, (bootStep + 1) * 110, 15);
        return;
    }

    if (wallpaperVideoElement && wallpaperVideoElement.readyState >= 2) {
        ctx.drawImage(wallpaperVideoElement, 0, 0, canvas.width, canvas.height);
    } else if (wallpaperImageObj && wallpaperImageObj.complete && wallpaperImageObj.src) {
        ctx.drawImage(wallpaperImageObj, 0, 0, canvas.width, canvas.height);
    } else {
        ctx.fillStyle = wallpaperBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (currentPhase === "Locked") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        let cardW = 740;
        let cardH = 500;
        let cardX = (canvas.width - cardW) / 2;
        let cardY = (canvas.height - cardH) / 2;

        ctx.fillStyle = "#232328";
        ctx.fillRect(cardX, cardY, cardW, cardH);
        ctx.strokeStyle = currentThemeColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(cardX, cardY, cardW, cardH);

        drawText("ANDLAND OS v1.4", 26, currentThemeColor, cardX + 240, cardY + 45, true);
        drawText(getFormattedTime(), 28, "#ffffff", cardX + 490, cardY + 80, true);
        drawText(getFormattedDate(), 11, "#a0a0a5", cardX + 490, cardY + 102, false);

        if (!addingNewAccount) {
            drawText(`User Profile: ${currentUsername}`, 14, "#ffffff", cardX + 40, cardY + 80, false);
            drawText("Enter password to decrypt secure storage:", 12, "#a0a0a5", cardX + 40, cardY + 102, false);

            ctx.fillStyle = "#000000";
            ctx.fillRect(cardX + 40, cardY + 120, 340, 42);
            ctx.strokeStyle = loginError ? "#ff453a" : currentThemeColor;
            ctx.lineWidth = 2;
            ctx.strokeRect(cardX + 40, cardY + 120, 340, 42);

            let stars = "*".repeat(typedPassword.length);
            drawText(stars, 22, "#ffffff", cardX + 55, cardY + 148, false);

            if (loginError) {
                drawText("INCORRECT CREDENTIALS", 11, "#ff453a", cardX + 55, cardY + 175, true);
            } else {
                drawText("Type password & press ENTER", 11, "#707075", cardX + 55, cardY + 175, false);
            }
        } else {
            drawText("CREATING NEW ACCOUNT", 15, currentThemeColor, cardX + 40, cardY + 80, true);
            if (regStep === 0) {
                drawText("Enter New Profile Name:", 13, "#ffffff", cardX + 40, cardY + 105, false);
                ctx.fillStyle = "#000000"; ctx.fillRect(cardX + 40, cardY + 122, 340, 35);
                drawText(inputBuffer + "_", 13, "#39ff14", cardX + 50, cardY + 145, false);
            } else {
                drawText(`Username selected: ${inputBuffer}`, 11, "#a0a0a5", cardX + 40, cardY + 100, false);
                drawText("Assign Key Password Structure:", 13, "#ffffff", cardX + 40, cardY + 122, false);
                ctx.fillStyle = "#000000"; ctx.fillRect(cardX + 40, cardY + 140, 340, 35);
                drawText(tempNewPass + "_", 13, "#39ff14", cardX + 50, cardY + 163, false);
            }
            drawText("Press ENTER to submit step progression.", 11, "#707075", cardX + 40, cardY + 185, false);
        }

        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(cardX + 25, cardY + 215, cardW - 50, 205);
        drawText("SELECT ACTIVE OS TARGET IDENTITY:", 11, "#a0a0a5", cardX + 40, cardY + 245, true);

        accountsList.forEach(function(acc, idx) {
            let pos = getAccountCardPos(idx, cardX, cardY);
            ctx.fillStyle = (idx === selectedAccountIdx) ? currentThemeColor : "#2a2a30";
            ctx.fillRect(pos.x, pos.y, 100, 45);

            if (idx === selectedAccountIdx) {
                ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
                ctx.strokeRect(pos.x, pos.y, 100, 45);
            }
            drawText(acc.user.slice(0, 8), 12, "#ffffff", pos.x + 10, pos.y + 27, idx === selectedAccountIdx);
        });

        ctx.fillStyle = addingNewAccount ? "#ffcc00" : "#34c759";
        ctx.fillRect(cardX + 40, cardY + 435, 130, 32);
        drawText(addingNewAccount ? "[Cancel]" : "+ Account", 11, "#000000", cardX + 65, cardY + 455, true);

        if (!addingNewAccount && currentUsername !== "User" && currentUsername !== "Guest") {
            ctx.fillStyle = "#ff453a";
            ctx.fillRect(cardX + 180, cardY + 435, 130, 32);
            drawText("[X] Delete", 11, "#ffffff", cardX + 210, cardY + 455, true);
        }
        return;
    }

    ctx.fillStyle = "#232328";
    ctx.fillRect(0, 0, canvas.width, 40);
    drawText(`AndlandOS v1.4 [User: ${currentUsername}]`, 14, currentThemeColor, 20, 25, true);
    drawText(getFormattedTime(), 14, "#ffffff", canvas.width - 210, 25, true);
    drawText("SYSTEM SECURE", 14, "#f0f0f5", canvas.width - 130, 25, false);

    if (showNotification) {
        ctx.fillStyle = "#2a2a35";
        ctx.fillRect(canvas.width - 320, 50, 300, 55);
        ctx.strokeStyle = currentThemeColor;
        ctx.strokeRect(canvas.width - 320, 50, 300, 55);
        ctx.fillStyle = "#ffffff";
        ctx.font = "12px monospace";
        ctx.fillText("[System Notification]", canvas.width - 310, 70);
        ctx.fillText(notificationText, canvas.width - 310, 92);
    }

    ctx.fillStyle = "#232328";
    ctx.fillRect(10, 50, 180, taskbarY - 60);
    drawText("NAVIGATION", 12, "#a0a0a5", 25, 80, true);
    drawText("[D] Desktop", 14, currentPhase === "Desktop" ? "#39ff14" : "#f0f0f5", 25, 115, false);
    drawText("[1] Console", 14, currentPhase === "Terminal" ? "#39ff14" : "#f0f0f5", 25, 150, false);
    drawText("[2] Settings", 14, currentPhase === "Settings" ? "#39ff14" : currentThemeColor, 25, 185, false);
    drawText("[3] Calculator", 14, currentPhase === "Calculator" ? "#39ff14" : "#f0f0f5", 25, 220, false);
    drawText("[4] AOS Store", 14, currentPhase === "Store" ? "#39ff14" : "#f0f0f5", 25, 255, false);
    drawText("[5] Camera", 14, currentPhase === "Camera" ? "#39ff14" : "#f0f0f5", 25, 290, false);
    drawText("[6] AOS Photos", 14, currentPhase === "Photos" ? "#39ff14" : "#f0f0f5", 25, 325, false);
    drawText("[7] Browser", 14, currentPhase === "Browser" ? "#39ff14" : "#f0f0f5", 25, 360, false);

    if (currentPhase === "Desktop") {
        drawText(`Welcome session, ${currentUsername}`, 22, "#f0f0f5", 215, 80, true);
        icons.forEach(function(icon) {
            ctx.fillStyle = "#232328";
            ctx.fillRect(icon.x, icon.y, icon.w, icon.h);
            ctx.fillStyle = icon.app === "Settings" ? currentThemeColor : icon.iconColor;
            ctx.fillRect(icon.x, icon.y + 68, icon.w, 12);
            drawText(icon.name, 11, "#f0f0f5", icon.x + 8, icon.y + 38, false);
        });
    } else if (currentPhase === "Terminal") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        ctx.fillStyle = currentThemeColor;
        ctx.fillRect(205, 50, canvas.width - 215, 30);
        drawText("AndlandOS v1.4 System Console", 14, "#ffffff", 220, 70, true);

        cmdLogs.forEach((log, idx) => {
            drawText(log, 13, "#39ff14", 220, 110 + (idx * 25), false);
        });
        drawText(`${currentUsername.toLowerCase()}@andlandos_core:~$ ` + cmdInput + "_", 13, "#ffffff", 220, taskbarY - 30, false);
    } else if (currentPhase === "Settings") {
        if (showEasterEggA) {
            ctx.fillStyle = "#000000";
            ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
            ctx.save();
            ctx.translate(canvas.width / 2, 220);
            ctx.rotate(spinAngle);
            drawText("A", 90, "#39ff14", -30, 30, true);
            ctx.restore();
            spinAngle += 0.05;
            drawText("Click anywhere to exit", 12, "#707075", (canvas.width / 2) - 70, 420, false);
            return;
        }

        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText("Control Panel & Environment Configuration", 18, "#ffffff", 225, 85, true);

        drawText("SELECT SYSTEM INTERFACE THEME COLOR FOR THIS USER:", 11, "#a0a0a5", 225, 125, true);
        themes.forEach(function(theme, idx) {
            ctx.fillStyle = theme.color;
            ctx.fillRect(225 + (idx * 85), 145, 75, 35);
            if (currentThemeColor === theme.color) {
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 3;
                ctx.strokeRect(225 + (idx * 85), 145, 75, 35);
            }
            drawText(theme.name, 11, "#ffffff", 235 + (idx * 85), 168, true);
        });

        drawText("SELECT PRIVATE USER WALLPAPER BACKGROUND:", 11, "#a0a0a5", 225, 205, true);
        wallpaperPresets.forEach(function(wp, idx) {
            ctx.fillStyle = wp.color;
            ctx.fillRect(225 + (idx * 85), 225, 75, 35);
            if (wallpaperBg === wp.color && !wallpaperImageObj && !wallpaperVideoElement) {
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 3;
                ctx.strokeRect(225 + (idx * 85), 225, 75, 35);
            }
            drawText(wp.name.split(" ")[0], 10, "#ffffff", 230 + (idx * 85), 246, true);
        });

        ctx.fillStyle = currentThemeColor;
        ctx.fillRect(660, 225, 195, 35);
        drawText("[📁 Wallpaper]", 11, "#ffffff", 695, 247, true);

        ctx.fillStyle = "#232328";
        ctx.fillRect(225, 320, 640, 155);
        drawText("CORE USER SECURITY & SYSTEM MAINTENANCE", 11, currentThemeColor, 245, 345, true);

        drawText(`[U] Change Username: ${currentUsername}`, 13, changingUser ? "#39ff14" : "#f0f0f5", 245, 375, false);
        if (changingUser) {
            ctx.fillStyle = "#000000"; ctx.fillRect(245, 385, 280, 24);
            ctx.strokeStyle = currentThemeColor; ctx.lineWidth = 1; ctx.strokeRect(245, 385, 280, 24);
            drawText(inputBuffer + "_", 13, "#39ff14", 252, 402, false);
            drawText("(Type & press ENTER)", 11, "#a0a0a5", 535, 402, false);
        }

        drawText(`[P] Change System Password: ${currentPassword}`, 13, changingPass ? "#39ff14" : "#f0f0f5", 245, 435, false);
        if (changingPass) {
            ctx.fillStyle = "#000000"; ctx.fillRect(245, 445, 280, 24);
            ctx.strokeStyle = currentThemeColor; ctx.lineWidth = 1; ctx.strokeRect(245, 445, 280, 24);
            drawText(inputBuffer + "_", 13, "#39ff14", 252, 462, false);
            drawText("(Type & press ENTER)", 11, "#a0a0a5", 535, 462, false);
        }
    } else if (currentPhase === "Calculator") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, 420, taskbarY - 60);
        ctx.fillStyle = "#007aff";
        ctx.fillRect(225, 75, 380, 50);
        drawText(calcInput, 22, "#ffffff", 245, 108, true);

        const buttons = [
            ["C", "(", ")", "/"],
            ["7", "8", "9", "*"],
            ["4", "5", "6", "-"],
            ["1", "2", "3", "+"],
            ["0", ".", "⌫", "="]
        ];
        buttons.forEach((row, rIdx) => {
            row.forEach((btn, cIdx) => {
                let bx = 225 + (cIdx * 95);
                let by = 140 + (rIdx * 55);
                ctx.fillStyle = "#2a2a32";
                ctx.fillRect(bx, by, 85, 48);
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 18px monospace";
                ctx.fillText(btn, bx + 32, by + 30);
            });
        });
    } else if (currentPhase === "Store") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText("AndlandOS Official Store", 18, "#ffffff", 225, 85, true);

        ctx.fillStyle = storeTab === "explore" ? currentThemeColor : "#2a2a30";
        ctx.fillRect(225, 110, 130, 30);
        drawText("App Explore", 12, "#ffffff", 245, 130, true);

        ctx.fillStyle = storeTab === "downloads" ? currentThemeColor : "#2a2a30";
        ctx.fillRect(365, 110, 140, 30);
        drawText("Downloads", 12, "#ffffff", 395, 130, true);

        if (storeTab === "explore") {
            availableStoreApps.forEach((app, idx) => {
                let ay = 170 + (idx * 55);
                ctx.fillStyle = "#2a2a30";
                ctx.fillRect(225, ay, 460, 42);
                drawText(app.name, 13, "#ffffff", 240, ay + 26, true);

                ctx.fillStyle = app.installed ? "#34c759" : (app.downloading ? "#ffcc00" : currentThemeColor);
                ctx.fillRect(700, ay + 6, 110, 30);
                let btnLabel = app.installed ? "[Installed]" : (app.downloading ? `${app.progress}%` : "[Download]");
                drawText(btnLabel, 11, "#ffffff", 710, ay + 26, true);
            });
        } else {
            drawText("INSTALLED APPS & MODULES (CLICK [LAUNCH]):", 12, "#a0a0a5", 225, 165, true);
            let installedCount = 0;
            availableStoreApps.forEach((app) => {
                if (app.installed) {
                    let ry = 185 + (installedCount * 52);
                    installedCount++;
                    ctx.fillStyle = "#2a2a30";
                    ctx.fillRect(225, ry, 420, 40);
                    drawText(`• ${app.name} [v1.0]`, 13, "#39ff14", 240, ry + 25, true);

                    ctx.fillStyle = currentThemeColor;
                    ctx.fillRect(660, ry + 5, 100, 30);
                    drawText("[Launch]", 11, "#ffffff", 680, ry + 24, true);
                }
            });
            if (installedCount === 0) {
                drawText("No apps downloaded yet. Check App Explore!", 13, "#707075", 225, 200, false);
            }
        }
    } else if (currentPhase === "App_Snake") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText(`AOS Arcade Snake  |  Score: ${snakeScore}`, 16, "#39ff14", 225, 80, true);

        ctx.fillStyle = "#34c759";
        ctx.fillRect(640, 60, 100, 28);
        drawText("[Restart]", 11, "#000000", 658, 78, true);

        ctx.fillStyle = "#2a2a30";
        ctx.fillRect(755, 60, 105, 28);
        drawText("[AOS Store]", 11, "#ffffff", 765, 78, true);

        const gx = 225;
        const gy = 100;
        ctx.fillStyle = "#000000";
        ctx.fillRect(gx, gy, SNAKE_COLS * SNAKE_CELL, SNAKE_ROWS * SNAKE_CELL);
        ctx.strokeStyle = currentThemeColor;
        ctx.strokeRect(gx, gy, SNAKE_COLS * SNAKE_CELL, SNAKE_ROWS * SNAKE_CELL);

        ctx.fillStyle = "#ff453a";
        ctx.fillRect(gx + snakeFood.x * SNAKE_CELL + 2, gy + snakeFood.y * SNAKE_CELL + 2, SNAKE_CELL - 4, SNAKE_CELL - 4);

        snake.forEach((seg, i) => {
            ctx.fillStyle = i === 0 ? "#ffffff" : "#39ff14";
            ctx.fillRect(gx + seg.x * SNAKE_CELL + 1, gy + seg.y * SNAKE_CELL + 1, SNAKE_CELL - 2, SNAKE_CELL - 2);
        });

        drawText("Use Arrow Keys or WASD to move", 12, "#a0a0a5", 225, gy + SNAKE_ROWS * SNAKE_CELL + 24, false);
        if (snakeGameOver) {
            drawText("GAME OVER! Click [Restart] or press Space/Enter", 15, "#ff453a", 245, gy + 150, true);
        }
    } else if (currentPhase === "App_Pixel") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText("Pixel Art Studio", 16, "#ffffff", 225, 80, true);

        ctx.fillStyle = "#2a2a30";
        ctx.fillRect(755, 60, 105, 28);
        drawText("[AOS Store]", 11, "#ffffff", 765, 78, true);

        const px0 = 225;
        const py0 = 100;
        ctx.fillStyle = "#111115";
        ctx.fillRect(px0, py0, PIXEL_GRID_W * PIXEL_SIZE, PIXEL_GRID_H * PIXEL_SIZE);

        for (let r = 0; r < PIXEL_GRID_H; r++) {
            for (let c = 0; c < PIXEL_GRID_W; c++) {
                if (pixelGrid[r][c]) {
                    ctx.fillStyle = pixelGrid[r][c];
                    ctx.fillRect(px0 + c * PIXEL_SIZE, py0 + r * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
                }
                ctx.strokeStyle = "#232328";
                ctx.lineWidth = 1;
                ctx.strokeRect(px0 + c * PIXEL_SIZE, py0 + r * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
            }
        }

        const palX = px0 + PIXEL_GRID_W * PIXEL_SIZE + 25;
        drawText("COLORS:", 12, "#a0a0a5", palX, py0 + 15, true);
        pixelPalette.forEach((col, i) => {
            const cy = py0 + 28 + (i * 34);
            ctx.fillStyle = col;
            ctx.fillRect(palX, cy, 32, 26);
            if (pixelSelectedColor === col) {
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 2;
                ctx.strokeRect(palX - 2, cy - 2, 36, 30);
            }
        });

        ctx.fillStyle = "#ff453a";
        ctx.fillRect(palX, py0 + 280, 100, 30);
        drawText("[Clear Grid]", 11, "#ffffff", palX + 10, py0 + 299, true);
    } else if (currentPhase === "App_Synth") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText("Retro Audio Synth", 16, "#ffffff", 225, 80, true);

        ctx.fillStyle = "#2a2a30";
        ctx.fillRect(755, 60, 105, 28);
        drawText("[AOS Store]", 11, "#ffffff", 765, 78, true);

        drawText("Click a note key to play tone:", 13, "#a0a0a5", 225, 130, false);
        synthNotes.forEach((note, idx) => {
            const kx = 225 + (idx * 76);
            const ky = 165;
            const active = synthActiveNote === note.label;
            ctx.fillStyle = active ? currentThemeColor : "#f0f0f5";
            ctx.fillRect(kx, ky, 68, 170);
            ctx.strokeStyle = "#000000";
            ctx.lineWidth = 2;
            ctx.strokeRect(kx, ky, 68, 170);
            drawText(note.label, 14, active ? "#ffffff" : "#000000", kx + 18, ky + 145, true);
        });
    } else if (currentPhase === "Camera") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText("AOS Camera", 18, "#ffffff", 225, 85, true);

        ctx.fillStyle = "#000000";
        ctx.fillRect(225, 120, 360, 260);

        if (cameraActive && videoElement.readyState >= 2) {
            ctx.save();
            ctx.translate(225 + 360, 120);
            ctx.scale(-1, 1);
            ctx.drawImage(videoElement, 0, 0, 360, 260);
            ctx.restore();
        } else {
            ctx.fillStyle = "#39ff14";
            ctx.font = "14px monospace";
            ctx.fillText(cameraErrorMsg || "[INITIALIZING CAMERA...]", 245, 245);
        }

        if (flashEffect) {
            ctx.fillStyle = "rgba(255,255,255,0.7)";
            ctx.fillRect(225, 120, 360, 260);
        }

        ctx.fillStyle = currentThemeColor;
        ctx.fillRect(225, 395, 150, 38);
        drawText("[Capture Photo]", 12, "#ffffff", 235, 420, true);

        ctx.fillStyle = isRecording ? "#ff453a" : "#34c759";
        ctx.fillRect(385, 395, 185, 38);
        drawText(isRecording ? "[Stop Recording]" : "[Start Recording]", 12, "#ffffff", 395, 420, true);

        if (isRecording) {
            ctx.fillStyle = "rgba(255, 69, 58, 0.2)";
            ctx.fillRect(225, 120, 360, 260);
            drawText("🔴 RECORDING IN PROGRESS...", 12, "#ff453a", 240, 145, true);
        }

        drawText(`Saved Media (${currentUsername}): ${savedMedia.length}`, 13, "#a0a0a5", 225, 455, false);
    } else if (currentPhase === "Photos") {
        ctx.fillStyle = "#1c1c21";
        ctx.fillRect(205, 50, canvas.width - 215, taskbarY - 60);
        drawText(`AOS Photos - Private Gallery [${currentUsername}]`, 16, "#ffffff", 225, 80, true);

        if (zoomedMediaIdx !== null) {
            ctx.fillStyle = "#000000";
            ctx.fillRect(225, 105, 640, 320);

            let item = preloadedMedia[zoomedMediaIdx];
            if (item) {
                if (item.type === 'photo' && item.element.complete) {
                    ctx.drawImage(item.element, 325, 120, 440, 240);
                } else if (item.type === 'video') {
                    if (item.element.paused) {
                        item.element.play().catch(e => console.log(e));
                    }
                    ctx.drawImage(item.element, 325, 120, 440, 240);
                }
            }

            if (item && item.type === 'photo') {
                ctx.fillStyle = currentThemeColor;
                ctx.fillRect(325, 375, 160, 35);
                drawText("[🖼️ Set Wallpaper]", 11, "#ffffff", 335, 397, true);
            }

            ctx.fillStyle = "#ff453a";
            ctx.fillRect(500, 375, 150, 35);
            drawText("[🗑️ Delete]", 11, "#ffffff", 535, 397, true);

            drawText("[Back to Gallery]", 13, currentThemeColor, 235, 400, true);
        } else if (savedMedia.length === 0) {
            drawText("No media captured yet for this profile.", 13, "#a0a0a5", 225, 140, false);
            drawText("Open Camera [5] to snap or record!", 12, "#707075", 225, 165, false);
        } else {
            savedMedia.forEach((mediaItem, idx) => {
                let px = 225 + ((idx % 3) * 140);
                let py = 110 + (Math.floor(idx / 3) * 130) - galleryScrollOffset;
                if (py >= 90 && py <= 420) {
                    let preItem = preloadedMedia[idx];
                    if (preItem && preItem.type === 'photo' && preItem.element.complete && preItem.element.naturalWidth > 0) {
                        ctx.drawImage(preItem.element, px, py, 120, 90);
                    } else if (preItem && preItem.type === 'video' && preItem.thumb && preItem.thumb.complete && preItem.thumb.naturalWidth > 0) {
                        ctx.drawImage(preItem.thumb, px, py, 120, 90);
                    } else {
                        ctx.fillStyle = "#111115";
                        ctx.fillRect(px, py, 120, 90);
                        drawText(mediaItem.type === 'video' ? "🎬 VIDEO" : "📸 PHOTO", 11, "#39ff14", px + 22, py + 50, true);
                    }
                    ctx.strokeStyle = currentThemeColor;
                    ctx.strokeRect(px, py, 120, 90);
                    drawText(`${mediaItem.type === 'video' ? '🎬' : '📸'} #${idx + 1}`, 10, "#ffffff", px + 10, py + 105, false);
                }
            });
        }
    } else if (currentPhase === "Browser") {
        ctx.fillStyle = "#007aff";
        ctx.fillRect(205, 50, canvas.width - 215, 35);
        drawText("AOS Web Browser - https://www.google.com", 12, "#ffffff", 215, 72, false);
        ctx.fillStyle = "#000000";
        ctx.fillRect(205, 85, canvas.width - 215, taskbarY - 95);
        drawText("Error: Cannot find server", 20, "#ff453a", 240, 140, true);
        drawText("Server not found - Trying to reconnect...", 14, "#ffffff", 240, 175, false);
    } else if (currentPhase === "Shutdown") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < shutdownLineCount; i++) {
            let clr = i === 0 ? "#ff453a" : "#ffffff";
            drawText(shutdownLogs[i], 13, clr, 30, 45 + (i * 26), false);
        }
        return;
    }

    ctx.fillStyle = "#16161c";
    ctx.fillRect(0, taskbarY, canvas.width, 50);
    ctx.strokeStyle = currentThemeColor;
    ctx.strokeRect(0, taskbarY, canvas.width, 50);

    drawText("AOS v1.4", 13, currentThemeColor, 20, taskbarY + 30, true);
    if (isRecording) {
        drawText("[🔴 RECORDING]", 11, "#ff453a", 120, taskbarY + 30, true);
    }
    drawText(`Vol: ${volume}%`, 13, "#ffffff", canvas.width - 320, taskbarY + 30, false);
    drawText("[Reset]", 13, "#39ff14", canvas.width - 195, taskbarY + 30, true);
    drawText("[Shutdown]", 13, "#ff453a", canvas.width - 120, taskbarY + 30, true);
}

const bootTimer = setInterval(function() {
    if (bootStep < bootLogs.length - 1) {
        bootStep++;
        render();
    } else {
        clearInterval(bootTimer);
        currentPhase = "Locked";
        loadUserSessionData();
        render();
    }
}, 500);

setInterval(() => {
    availableStoreApps.forEach(app => {
        if (app.downloading) {
            app.progress += 5;
            if (app.progress >= 100) {
                app.progress = 100;
                app.downloading = false;
                app.installed = true;
                saveStoreState();
            }
        }
    });

    if (currentPhase === "App_Snake" && !snakeGameOver) {
        snakeTickCounter++;
        if (snakeTickCounter >= 5) {
            snakeTickCounter = 0;
            stepSnakeGame();
        }
    }

    if (isSystemOn) {
        render();
    }
}, 30);

function runLinuxShutdownSequence() {
    let shutdownTimer = setInterval(function() {
        if (shutdownLineCount < shutdownLogs.length) {
            shutdownLineCount++;
            render();
        } else {
            clearInterval(shutdownTimer);
            setTimeout(function() {
                isSystemOn = false;
                render();
            }, 1000);
        }
    }, 200);
}

window.addEventListener('keydown', function(e) {
    if (!isSystemOn) return;

    if (currentPhase === "Locked" && addingNewAccount) {
        e.preventDefault();
        if (e.key === "Enter") {
            if (regStep === 0) {
                let cleanName = inputBuffer.trim();
                if (cleanName.length > 0) {
                    inputBuffer = cleanName;
                    regStep = 1;
                    tempNewPass = "";
                }
            } else {
                accountsList.push({
                    user: inputBuffer,
                    pass: tempNewPass,
                    theme: currentThemeColor
                });
                localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
                addingNewAccount = false;
                regStep = 0;
                inputBuffer = "";
                switchUserSession(accountsList.length - 1);
                tempNewPass = "";
            }
            render();
            return;
        } else if (e.key === "Backspace") {
            if (regStep === 0) inputBuffer = inputBuffer.slice(0, -1);
            else tempNewPass = tempNewPass.slice(0, -1);
            render();
            return;
        } else if (e.key.length === 1) {
            if (regStep === 0 && inputBuffer.length < 16) inputBuffer += e.key;
            else if (regStep === 1 && tempNewPass.length < 16) tempNewPass += e.key;
            render();
            return;
        }
        return;
    }

    if (currentPhase === "Settings" && (changingUser || changingPass)) {
        e.preventDefault();
        if (e.key === "Enter") {
            let trimmed = inputBuffer.trim();
            if (changingUser && trimmed.length > 0) {
                currentUsername = trimmed;
                accountsList[selectedAccountIdx].user = currentUsername;
                localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
                loadUserSessionData();
                notificationText = "Username updated!";
                showNotification = true;
                setTimeout(() => { showNotification = false; }, 3000);
            } else if (changingPass) {
                currentPassword = inputBuffer;
                accountsList[selectedAccountIdx].pass = currentPassword;
                localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
                notificationText = "Password updated!";
                showNotification = true;
                setTimeout(() => { showNotification = false; }, 3000);
            }
            changingUser = false;
            changingPass = false;
            inputBuffer = "";
            render();
            return;
        } else if (e.key === "Escape") {
            changingUser = false;
            changingPass = false;
            inputBuffer = "";
            render();
            return;
        } else if (e.key === "Backspace") {
            inputBuffer = inputBuffer.slice(0, -1);
            render();
            return;
        } else if (e.key.length === 1 && inputBuffer.length < 20) {
            inputBuffer += e.key;
            render();
            return;
        }
        return;
    }

    if (currentPhase === "Terminal") {
        e.preventDefault();
        if (e.key === "Enter") {
            runConsoleCommand(cmdInput);
            cmdInput = "";
            render();
            return;
        } else if (e.key === "Backspace") {
            cmdInput = cmdInput.slice(0, -1);
            render();
            return;
        } else if (e.key.length === 1 && cmdInput.length < 48) {
            cmdInput += e.key;
            render();
            return;
        }
    }

    if (currentPhase === "App_Snake") {
        if (e.key === "ArrowUp" || e.key.toUpperCase() === "W") {
            if (snakeDir.y !== 1) nextSnakeDir = { x: 0, y: -1 };
            return;
        }
        if (e.key === "ArrowDown" || e.key.toUpperCase() === "S") {
            if (snakeDir.y !== -1) nextSnakeDir = { x: 0, y: 1 };
            return;
        }
        if (e.key === "ArrowLeft" || e.key.toUpperCase() === "A") {
            if (snakeDir.x !== 1) nextSnakeDir = { x: -1, y: 0 };
            return;
        }
        if (e.key === "ArrowRight" || e.key.toUpperCase() === "D") {
            if (snakeDir.x !== -1) nextSnakeDir = { x: 1, y: 0 };
            return;
        }
        if (snakeGameOver && (e.key === "Enter" || e.key === " ")) {
            resetSnakeGame();
            render();
            return;
        }
    }

    if (e.key.toUpperCase() === 'F') {
        if (!document.fullscreenElement) canvas.requestFullscreen().catch(err => console.log(err));
        else document.exitFullscreen();
        return;
    }

    if (currentPhase === "Locked" && !addingNewAccount) {
        if (e.key === "Enter") {
            if (typedPassword === currentPassword) {
                currentPhase = "Desktop";
                typedPassword = "";
                loadUserSessionData();
            } else {
                typedPassword = "";
                loginError = true;
            }
        } else if (e.key === "Backspace") {
            typedPassword = typedPassword.slice(0, -1);
        } else if (e.key.length === 1 && typedPassword.length < 15) {
            typedPassword += e.key;
        }
        render();
        return;
    }

    const key = e.key.toUpperCase();
    if (currentPhase === "Settings" && key === 'U') {
        changingUser = true;
        changingPass = false;
        inputBuffer = currentUsername;
        render();
        return;
    }
    if (currentPhase === "Settings" && key === 'P') {
        changingPass = true;
        changingUser = false;
        inputBuffer = currentPassword;
        render();
        return;
    }
    if (key === 'D') { currentPhase = "Desktop"; stopWebcam(); zoomedMediaIdx = null; }
    if (key === '1') { currentPhase = "Terminal"; stopWebcam(); zoomedMediaIdx = null; }
    if (key === '2') { currentPhase = "Settings"; zoomedMediaIdx = null; }
    if (key === '3') { currentPhase = "Calculator"; stopWebcam(); zoomedMediaIdx = null; }
    if (key === '4') { currentPhase = "Store"; stopWebcam(); zoomedMediaIdx = null; }
    if (key === '5') { currentPhase = "Camera"; startWebcam(); zoomedMediaIdx = null; }
    if (key === '6') { currentPhase = "Photos"; stopWebcam(); zoomedMediaIdx = null; loadUserSessionData(); }
    if (key === '7') { currentPhase = "Browser"; stopWebcam(); zoomedMediaIdx = null; }
    render();
});

canvas.addEventListener('click', function(e) {
    window.focus();
    if (currentPhase === "Booting" || !isSystemOn) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (currentPhase !== "Locked" && mouseY >= taskbarY && mouseX >= canvas.width - 210 && mouseX <= canvas.width - 135) {
        stopWebcam();
        location.reload();
        return;
    }

    if (currentPhase !== "Locked" && mouseY >= taskbarY && mouseX >= canvas.width - 130) {
        stopWebcam();
        currentPhase = "Shutdown";
        shutdownLineCount = 0;
        render();
        runLinuxShutdownSequence();
        return;
    }

    if (currentPhase === "Locked") {
        let cardW = 740, cardH = 500;
        let cardX = (canvas.width - cardW) / 2;
        let cardY = (canvas.height - cardH) / 2;

        if (mouseX >= cardX + 40 && mouseX <= cardX + 170 && mouseY >= cardY + 435 && mouseY <= cardY + 467) {
            addingNewAccount = !addingNewAccount;
            regStep = 0;
            inputBuffer = "";
            tempNewPass = "";
            render();
            return;
        }

        if (!addingNewAccount && currentUsername !== "User" && currentUsername !== "Guest") {
            if (mouseX >= cardX + 180 && mouseX <= cardX + 310 && mouseY >= cardY + 435 && mouseY <= cardY + 467) {
                accountsList.splice(selectedAccountIdx, 1);
                if (accountsList.length === 0) accountsList = [...defaultAccounts];
                localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
                switchUserSession(0);
                render();
                return;
            }
        }

        accountsList.forEach(function(acc, idx) {
            let pos = getAccountCardPos(idx, cardX, cardY);
            if (mouseX >= pos.x && mouseX <= pos.x + 100 && mouseY >= pos.y && mouseY <= pos.y + 45) {
                addingNewAccount = false;
                switchUserSession(idx);
            }
        });
        render();
        return;
    }

    if (mouseX >= 10 && mouseX <= 190 && mouseY >= 50 && mouseY < taskbarY) {
        stopWebcam();
        zoomedMediaIdx = null;
        changingUser = false;
        changingPass = false;
        if (mouseY >= 105 && mouseY <= 135) currentPhase = "Desktop";
        if (mouseY >= 140 && mouseY <= 170) currentPhase = "Terminal";
        if (mouseY >= 175 && mouseY <= 205) currentPhase = "Settings";
        if (mouseY >= 210 && mouseY <= 240) currentPhase = "Calculator";
        if (mouseY >= 245 && mouseY <= 275) currentPhase = "Store";
        if (mouseY >= 280 && mouseY <= 310) { currentPhase = "Camera"; startWebcam(); }
        if (mouseY >= 315 && mouseY <= 345) { currentPhase = "Photos"; loadUserSessionData(); }
        if (mouseY >= 350 && mouseY <= 380) currentPhase = "Browser";
        render();
        return;
    }

    if (currentPhase === "App_Snake") {
        if (mouseX >= 640 && mouseX <= 740 && mouseY >= 60 && mouseY <= 88) {
            resetSnakeGame();
            render();
            return;
        }
        if (mouseX >= 755 && mouseX <= 860 && mouseY >= 60 && mouseY <= 88) {
            currentPhase = "Store";
            storeTab = "downloads";
            render();
            return;
        }
    }

    if (currentPhase === "App_Pixel") {
        if (mouseX >= 755 && mouseX <= 860 && mouseY >= 60 && mouseY <= 88) {
            currentPhase = "Store";
            storeTab = "downloads";
            render();
            return;
        }
        const px0 = 225;
        const py0 = 100;
        const palX = px0 + PIXEL_GRID_W * PIXEL_SIZE + 25;

        pixelPalette.forEach((col, i) => {
            const cy = py0 + 28 + (i * 34);
            if (mouseX >= palX && mouseX <= palX + 32 && mouseY >= cy && mouseY <= cy + 26) {
                pixelSelectedColor = col;
                render();
            }
        });

        if (mouseX >= palX && mouseX <= palX + 100 && mouseY >= py0 + 280 && mouseY <= py0 + 310) {
            pixelGrid = Array.from({ length: PIXEL_GRID_H }, () => Array(PIXEL_GRID_W).fill(null));
            render();
            return;
        }

        const c = Math.floor((mouseX - px0) / PIXEL_SIZE);
        const r = Math.floor((mouseY - py0) / PIXEL_SIZE);
        if (r >= 0 && r < PIXEL_GRID_H && c >= 0 && c < PIXEL_GRID_W) {
            pixelGrid[r][c] = pixelGrid[r][c] === pixelSelectedColor ? null : pixelSelectedColor;
            render();
            return;
        }
    }

    if (currentPhase === "App_Synth") {
        if (mouseX >= 755 && mouseX <= 860 && mouseY >= 60 && mouseY <= 88) {
            currentPhase = "Store";
            storeTab = "downloads";
            render();
            return;
        }
        synthNotes.forEach((note, idx) => {
            const kx = 225 + (idx * 76);
            const ky = 165;
            if (mouseX >= kx && mouseX <= kx + 68 && mouseY >= ky && mouseY <= ky + 170) {
                playSynthTone(note.freq, note.label);
                render();
            }
        });
    }

    if (currentPhase === "Camera") {
        if (mouseX >= 225 && mouseX <= 375 && mouseY >= 395 && mouseY <= 433) {
            if (cameraActive && videoElement.readyState >= 2) {
                let tempCanvas = document.createElement('canvas');
                tempCanvas.width = 360;
                tempCanvas.height = 260;
                let tCtx = tempCanvas.getContext('2d');
                tCtx.translate(360, 0);
                tCtx.scale(-1, 1);
                tCtx.drawImage(videoElement, 0, 0, 360, 260);
                let dataUrl = tempCanvas.toDataURL('image/png');
                savedMedia.push({ type: 'photo', data: dataUrl });
                saveUserMedia();
                flashEffect = true;
                render();
                setTimeout(() => { flashEffect = false; render(); }, 150);
            }
            return;
        }
        if (mouseX >= 385 && mouseX <= 570 && mouseY >= 395 && mouseY <= 433) {
            if (!isRecording) {
                if (mediaRecorder && cameraActive && videoElement.readyState >= 2) {
                    let tempCanvas = document.createElement('canvas');
                    tempCanvas.width = 360;
                    tempCanvas.height = 260;
                    let tCtx = tempCanvas.getContext('2d');
                    tCtx.translate(360, 0);
                    tCtx.scale(-1, 1);
                    tCtx.drawImage(videoElement, 0, 0, 360, 260);
                    currentRecordingPoster = tempCanvas.toDataURL('image/png');
                    recordedChunks = [];
                    mediaRecorder.start();
                    isRecording = true;
                }
            } else {
                if (mediaRecorder) {
                    mediaRecorder.stop();
                    isRecording = false;
                }
            }
            render();
            return;
        }
    }

    if (currentPhase === "Photos") {
        if (zoomedMediaIdx !== null) {
            if (mouseX >= 235 && mouseX <= 380 && mouseY >= 375 && mouseY <= 415) {
                zoomedMediaIdx = null;
                render();
                return;
            }
            let item = preloadedMedia[zoomedMediaIdx];
            if (item && item.type === 'photo') {
                if (mouseX >= 325 && mouseX <= 485 && mouseY >= 375 && mouseY <= 410) {
                    wallpaperVideoElement = null;
                    wallpaperImageObj = new Image();
                    wallpaperImageObj.src = savedMedia[zoomedMediaIdx].data;
                    saveUserWallpaper(savedMedia[zoomedMediaIdx].data);
                    render();
                    return;
                }
            }
            if (mouseX >= 500 && mouseX <= 650 && mouseY >= 375 && mouseY <= 415) {
                savedMedia.splice(zoomedMediaIdx, 1);
                saveUserMedia();
                zoomedMediaIdx = null;
                render();
                return;
            }
        } else {
            savedMedia.forEach((mediaItem, idx) => {
                let px = 225 + ((idx % 3) * 140);
                let py = 110 + (Math.floor(idx / 3) * 130) - galleryScrollOffset;
                if (mouseX >= px && mouseX <= px + 120 && mouseY >= py && mouseY <= py + 90) {
                    zoomedMediaIdx = idx;
                    render();
                }
            });
        }
    }

    if (currentPhase === "Store") {
        if (mouseX >= 225 && mouseX <= 355 && mouseY >= 110 && mouseY <= 140) { storeTab = "explore"; render(); return; }
        if (mouseX >= 365 && mouseX <= 505 && mouseY >= 110 && mouseY <= 140) { storeTab = "downloads"; render(); return; }

        if (storeTab === "explore") {
            availableStoreApps.forEach((app, idx) => {
                let ay = 170 + (idx * 55);
                if (mouseX >= 700 && mouseX <= 810 && mouseY >= ay + 6 && mouseY <= ay + 36) {
                    if (!app.installed && !app.downloading) {
                        app.downloading = true;
                        app.progress = 0;
                        saveStoreState();
                        render();
                    }
                }
            });
        } else {
            let installedIdx = 0;
            availableStoreApps.forEach((app) => {
                if (app.installed) {
                    let ry = 185 + (installedIdx * 52);
                    installedIdx++;
                    if (mouseX >= 660 && mouseX <= 760 && mouseY >= ry + 5 && mouseY <= ry + 35) {
                        if (app.id === "snake") {
                            resetSnakeGame();
                            currentPhase = "App_Snake";
                        } else if (app.id === "pixel") {
                            currentPhase = "App_Pixel";
                        } else if (app.id === "synth") {
                            currentPhase = "App_Synth";
                        }
                        render();
                    }
                }
            });
        }
    }

    if (currentPhase === "Calculator") {
        const buttons = [
            ["C", "(", ")", "/"],
            ["7", "8", "9", "*"],
            ["4", "5", "6", "-"],
            ["1", "2", "3", "+"],
            ["0", ".", "⌫", "="]
        ];
        buttons.forEach((row, rIdx) => {
            row.forEach((btn, cIdx) => {
                let bx = 225 + (cIdx * 95);
                let by = 140 + (rIdx * 55);
                if (mouseX >= bx && mouseX <= bx + 85 && mouseY >= by && mouseY <= by + 48) {
                    if (btn === "C") {
                        calcInput = "0";
                    } else if (btn === "⌫") {
                        calcInput = calcInput.length > 1 ? calcInput.slice(0, -1) : "0";
                    } else if (btn === "=") {
                        calcInput = evalMathExpression(calcInput);
                    } else {
                        if (calcInput === "0" || calcInput === "Error") calcInput = btn;
                        else calcInput += btn;
                    }
                }
            });
        });
    }

    if (currentPhase === "Settings") {
        if (showEasterEggA) {
            showEasterEggA = false;
            render();
            return;
        }

        themes.forEach(function(theme, idx) {
            let tx = 225 + (idx * 85);
            if (mouseX >= tx && mouseX <= tx + 75 && mouseY >= 145 && mouseY <= 180) {
                currentThemeColor = theme.color;
                accountsList[selectedAccountIdx].theme = currentThemeColor;
                localStorage.setItem('andland_accounts', JSON.stringify(accountsList));
                render();
            }
        });

        wallpaperPresets.forEach(function(wp, idx) {
            let wx = 225 + (idx * 85);
            if (mouseX >= wx && mouseX <= wx + 75 && mouseY >= 225 && mouseY <= 260) {
                wallpaperVideoElement = null;
                wallpaperImageObj = null;
                wallpaperBg = wp.color;
                saveUserWallpaper(wp.color);
                render();
            }
        });

        if (mouseX >= 660 && mouseX <= 855 && mouseY >= 225 && mouseY <= 260) {
            let fileInput = document.getElementById('wallpaperUploadInput');
            if (fileInput) fileInput.click();
            return;
        }

        if (mouseX >= 225 && mouseX <= 865 && mouseY >= 352 && mouseY <= 395) {
            changingUser = true;
            changingPass = false;
            inputBuffer = currentUsername;
            render();
            return;
        }

        if (mouseX >= 225 && mouseX <= 865 && mouseY >= 412 && mouseY <= 455) {
            changingPass = true;
            changingUser = false;
            inputBuffer = currentPassword;
            render();
            return;
        }
    }

    if (currentPhase === "Desktop") {
        icons.forEach(function(icon) {
            if (mouseX >= icon.x && mouseX <= (icon.x + icon.w) && mouseY >= icon.y && mouseY <= (icon.y + icon.h)) {
                if (icon.app === "Shutdown") {
                    currentPhase = "Shutdown";
                    shutdownLineCount = 0;
                    render();
                    runLinuxShutdownSequence();
                    return;
                }
                if (icon.app === "Camera") {
                    currentPhase = "Camera";
                    startWebcam();
                    render();
                    return;
                }
                if (icon.app === "Photos") {
                    currentPhase = "Photos";
                    loadUserSessionData();
                    render();
                    return;
                }
                currentPhase = icon.app;
            }
        });
    }
    render();
});

loadUserSessionData();
render();
  </script>
</body>
</html>
