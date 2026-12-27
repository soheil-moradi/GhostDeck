const signale = require("signale");
const {app, BrowserWindow, dialog} = require("electron");

process.on("uncaughtException", e => {
    signale.fatal(e);
    dialog.showErrorBox("GhostDeck crashed", e.message || "Cannot retrieve error message.");
    if (tty) {
        tty.close();
    }
    if (extraTtys) {
        Object.keys(extraTtys).forEach(key => {
            if (extraTtys[key] !== null) {
                extraTtys[key].close();
            }
        });
    }
    process.exit(1);
});

signale.start(`Starting GhostDeck v${app.getVersion()}`);
signale.info(`With Node ${process.versions.node} and Electron ${process.versions.electron}`);
signale.info(`Renderer is Chrome ${process.versions.chrome}`);

// Renderer smoke runs use an isolated profile and never touch the normal session.
const smoke = process.argv.includes("--renderer-smoke");
const smokeDir = smoke ? require("node:fs").mkdtempSync(require("node:path").join(app.getPath("temp"), "ghostdeck-smoke-")) : null;
if (smokeDir) app.setPath("userData", smokeDir);
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
    signale.fatal("Error: Another instance of GhostDeck is already running. Cannot proceed.");
    app.exit(1);
}

signale.time("Startup");

const electron = require("electron");
require('@electron/remote/main').initialize()
const ipc = electron.ipcMain;
const path = require("path");
const { pathToFileURL } = require("url");
const fs = require("fs");
const which = require("which");
const Terminal = require("./classes/terminal.class.js").Terminal;
const {selectDisplay, windowBounds, startupCwd} = require("./ghostdeck/display.cjs");

const uiURL = pathToFileURL(path.join(__dirname, "ui.html")).href;
function isTrustedRenderer(event) {
    return win && !win.isDestroyed() && event.sender === win.webContents &&
        event.senderFrame?.routingId === win.webContents.mainFrame.routingId &&
        event.senderFrame?.processId === win.webContents.mainFrame.processId && event.senderFrame.url === uiURL;
}
ipc.on("log", (e, type, content) => {
    if (isTrustedRenderer(e) && ["error", "debug", "info", "note", "warn"].includes(type) && typeof content === "string") signale[type](content.slice(0, 4096));
});

var win, tty, extraTtys;
const settingsFile = path.join(electron.app.getPath("userData"), "settings.json");
const shortcutsFile = path.join(electron.app.getPath("userData"), "shortcuts.json");
const lastWindowStateFile = path.join(electron.app.getPath("userData"), "lastWindowState.json");
const themesDir = path.join(electron.app.getPath("userData"), "themes");
const innerThemesDir = path.join(__dirname, "assets/themes");
const kblayoutsDir = path.join(electron.app.getPath("userData"), "keyboards");
const innerKblayoutsDir = path.join(__dirname, "assets/kb_layouts");
const fontsDir = path.join(electron.app.getPath("userData"), "fonts");
const innerFontsDir = path.join(__dirname, "assets/fonts");

// Unset proxy env variables to avoid connection problems on the internal websockets
// See #222
if (process.env.http_proxy) delete process.env.http_proxy;
if (process.env.https_proxy) delete process.env.https_proxy;

// Fix userData folder not setup on Windows
try {
    fs.mkdirSync(electron.app.getPath("userData"));
    signale.info(`Created config dir at ${electron.app.getPath("userData")}`);
} catch(e) {
    signale.info(`Base config dir is ${electron.app.getPath("userData")}`);
}
// Create default settings file
if (!fs.existsSync(settingsFile)) {
    fs.writeFileSync(settingsFile, JSON.stringify({
        shell: (process.platform === "win32") ? "powershell.exe" : "bash",
        shellArgs: '',
        cwd: electron.app.getPath("home"),
        keyboard: "en-US",
        theme: "tron",
        termFontSize: 15,
        audio: true,
        audioVolume: 1.0,
        disableFeedbackAudio: false,
        clockHours: 24,
        pingAddr: "1.1.1.1",
        externalNetworkChecks: false,
        nointro: false,
        nocursor: false,
        forceFullscreen: true,
        allowWindowed: false,
        excludeThreadsFromToplist: true,
        hideDotfiles: false,
        fsListView: false,
        experimentalGlobeFeatures: false,
        experimentalFeatures: false
    }, "", 4));
    signale.info(`Default settings written to ${settingsFile}`);
}
// Create default shortcuts file
if (!fs.existsSync(shortcutsFile)) {
    fs.writeFileSync(shortcutsFile, JSON.stringify([
        { type: "app", trigger: "Ctrl+Shift+C", action: "COPY", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+V", action: "PASTE", enabled: true },
        { type: "app", trigger: "Ctrl+Tab", action: "NEXT_TAB", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+Tab", action: "PREVIOUS_TAB", enabled: true },
        { type: "app", trigger: "Ctrl+X", action: "TAB_X", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+S", action: "SETTINGS", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+K", action: "SHORTCUTS", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+F", action: "FUZZY_SEARCH", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+L", action: "FS_LIST_VIEW", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+H", action: "FS_DOTFILES", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+P", action: "KB_PASSMODE", enabled: true },
        { type: "app", trigger: "Ctrl+Shift+I", action: "DEV_DEBUG", enabled: false },
        { type: "app", trigger: "Ctrl+Shift+F5", action: "DEV_RELOAD", enabled: true },
        { type: "shell", trigger: "Ctrl+Shift+Alt+Space", action: "neofetch", linebreak: true, enabled: false }
    ], "", 4));
    signale.info(`Default keymap written to ${shortcutsFile}`);
}
//Create default window state file
if(!fs.existsSync(lastWindowStateFile)) {
    fs.writeFileSync(lastWindowStateFile, JSON.stringify({
        useFullscreen: true
    }, "", 4));
    signale.info(`Default last window state written to ${lastWindowStateFile}`);
}

// Copy default themes & keyboard layouts & fonts
signale.pending("Mirroring internal assets...");
try {
    fs.mkdirSync(themesDir);
} catch(e) {
    // Folder already exists
}
fs.readdirSync(innerThemesDir).forEach(e => {
    fs.writeFileSync(path.join(themesDir, e), fs.readFileSync(path.join(innerThemesDir, e), {encoding:"utf-8"}));
});
try {
    fs.mkdirSync(kblayoutsDir);
} catch(e) {
    // Folder already exists
}
fs.readdirSync(innerKblayoutsDir).forEach(e => {
    fs.writeFileSync(path.join(kblayoutsDir, e), fs.readFileSync(path.join(innerKblayoutsDir, e), {encoding:"utf-8"}));
});
try {
    fs.mkdirSync(fontsDir);
} catch(e) {
    // Folder already exists
}
fs.readdirSync(innerFontsDir).forEach(e => {
    fs.writeFileSync(path.join(fontsDir, e), fs.readFileSync(path.join(innerFontsDir, e)));
});

// Version history logging
const versionHistoryPath = path.join(electron.app.getPath("userData"), "versions_log.json");
var versionHistory = fs.existsSync(versionHistoryPath) ? require(versionHistoryPath) : {};
var version = app.getVersion();
if (typeof versionHistory[version] === "undefined") {
	versionHistory[version] = {
		firstSeen: Date.now(),
		lastSeen: Date.now()
	};
} else {
	versionHistory[version].lastSeen = Date.now();
}
fs.writeFileSync(versionHistoryPath, JSON.stringify(versionHistory, 0, 2), {encoding:"utf-8"});

function createWindow(settings) {
    signale.info("Creating window...");

    const display = selectDisplay(electron.screen.getAllDisplays(), electron.screen.getPrimaryDisplay(), settings.monitor);
    const fullscreen = !process.argv.includes("--windowed") && settings.forceFullscreen !== false && require(lastWindowStateFile).useFullscreen !== false;
    const bounds = windowBounds(display);
    win = new BrowserWindow({
        title: "GhostDeck",
        ...bounds,
        show: false,
        resizable: true,
        movable: true,
        fullscreen,
        autoHideMenuBar: true,
        frame: false,
        backgroundColor: '#000000',
        webPreferences: {
            devTools: true,

            contextIsolation: false,
            backgroundThrottling: false,
            webSecurity: true,
            nodeIntegration: true,
            nodeIntegrationInSubFrames: false,
            allowRunningInsecureContent: false,
            experimentalFeatures: false,
            webviewTag: false,
            nodeIntegrationInWorker: false
        }
    });

    require("@electron/remote/main").enable(win.webContents);
    win.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    win.webContents.session.setPermissionCheckHandler(() => false);
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-attach-webview", event => event.preventDefault());
    win.webContents.on("will-navigate", (event, target) => {
        if ((typeof target === "string" ? target : target?.url) !== uiURL) event.preventDefault();
    });
    win.webContents.on("did-start-navigation", (_event, details, _sameDocument, isMainFrame) => {
        // Electron versions use either NavigationDetails or positional arguments.
        const main = typeof details === "object" ? details.isMainFrame : isMainFrame;
        if (main && tty) {
            tty.disconnectRenderer();
            if (extraTtys) Object.values(extraTtys).forEach(term => term?.close());
            if (extraTtys) Object.keys(extraTtys).forEach(key => { extraTtys[key] = null; });
        }
    });
    win.loadFile(path.join(__dirname, "ui.html"));

    signale.complete("Frontend window created!");
    win.show();
    const rememberFullscreen = value => {
        try { fs.writeFileSync(lastWindowStateFile, JSON.stringify({useFullscreen:value}, null, 4)); }
        catch (err) { signale.warn("Could not save fullscreen state: " + err.message); }
    };
    win.on("enter-full-screen", () => rememberFullscreen(true));
    win.on("leave-full-screen", () => rememberFullscreen(false));
    win.webContents.on("before-input-event", (event, input) => {
        if (input.type === "keyDown" && input.key === "F11" && !input.isAutoRepeat) {
            event.preventDefault();
            win.setFullScreen(!win.isFullScreen());
        }
    });
    // The Wayland compositor owns placement; only resize/reposition a disappearing
    // display's window on X11 where global coordinates are supported.
    const recoverDisplay = () => {
        if (!win || win.isDestroyed() || win.isFullScreen() || process.env.XDG_SESSION_TYPE === "wayland") return;
        const area = win.getBounds();
        const visible = electron.screen.getAllDisplays().some(({bounds:b}) =>
            area.x < b.x+b.width && area.x+area.width > b.x && area.y < b.y+b.height && area.y+area.height > b.y);
        if (!visible) win.setBounds(windowBounds(electron.screen.getPrimaryDisplay()));
    };
    electron.screen.on("display-removed", recoverDisplay);
    electron.screen.on("display-metrics-changed", recoverDisplay);
    win.on("closed", () => {
        electron.screen.removeListener("display-removed", recoverDisplay);
        electron.screen.removeListener("display-metrics-changed", recoverDisplay);
    });

    signale.watch("Waiting for frontend connection...");
}

app.on('ready', async () => {
    signale.pending(`Loading settings file...`);
    let settings = require(settingsFile);
    if (typeof settings.shellArgs === "string") settings.shellArgs = settings.shellArgs.trim() ? settings.shellArgs.trim().split(/\s+/) : [];
    signale.pending(`Resolving shell path...`);
    settings.shell = await which(settings.shell).catch(e => { throw(e) });
    signale.info(`Shell found at ${settings.shell}`);
    signale.success(`Settings loaded!`);

    // Migrate the old generated default without overwriting a custom directory.
    const cwd = startupCwd(settings.cwd, app.getPath("userData"), app.getPath("home"));
    if (cwd !== settings.cwd) {
        const stored = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
        stored.cwd = cwd;
        fs.writeFileSync(settingsFile, JSON.stringify(stored, null, 4));
        settings.cwd = cwd;
    }
    if (!fs.existsSync(settings.cwd)) throw new Error("Configured cwd path does not exist.");

    // See #366
    let cleanEnv = { ...process.env };

    Object.assign(cleanEnv, {
        TERM: "xterm-256color",
        COLORTERM: "truecolor",
        TERM_PROGRAM: "GhostDeck",
        TERM_PROGRAM_VERSION: app.getVersion()
    }, settings.env);

    signale.pending(`Creating new terminal process using Electron IPC`);
    tty = new Terminal({
        role: "server",
        shell: settings.shell,
        params: settings.shellArgs || '',
        cwd: settings.cwd,
        env: cleanEnv,
        port: 3000,
        isTrustedRenderer
    });
    signale.success(`Terminal back-end initialized!`);
    tty.onclosed = (code, signal) => {
        tty.ondisconnected = () => {};
        signale.complete("Terminal exited", code, signal);
        app.quit();
    };
    tty.onopened = () => {
        signale.success("Connected to frontend!");
        signale.timeEnd("Startup");
    };
    tty.onresized = (cols, rows) => {
        signale.info("Resized TTY to ", cols, rows);
    };
    tty.ondisconnected = () => {
        signale.error("Lost connection to frontend");
        signale.watch("Waiting for frontend connection...");
    };

    // Support for multithreaded systeminformation calls
    signale.pending("Starting multithreaded calls controller...");
    require("./_multithread.js")(isTrustedRenderer);

    createWindow(settings);

    // Support for more terminals, used for creating tabs (currently limited to 4 extra terms)
    extraTtys = {};
    const basePort = 3002;

    for (let i = 0; i < 4; i++) {
        extraTtys[basePort+i] = null;
    }

    ipc.handle("ttyspawn", (e) => {
        if (!isTrustedRenderer(e)) throw new Error("Untrusted terminal request");
        let port = null;
        Object.keys(extraTtys).forEach(key => {
            if (extraTtys[key] === null && port === null) {
                port = key;
            }
        });

        if (port === null) {
            signale.error("TTY spawn denied (Reason: exceeded max TTYs number)");
            return "ERROR: max number of ttys reached";
        } else {
            signale.pending(`Creating new TTY process for channel ${port}`);
            let term = new Terminal({
                role: "server",
                shell: settings.shell,
                params: settings.shellArgs || '',
                cwd: tty.tty._cwd || settings.cwd,
                env: cleanEnv,
                port: Number(port),
                isTrustedRenderer
            });
            signale.success(`New terminal back-end initialized at ${port}`);
            term.onclosed = (code, signal) => {
                signale.complete(`TTY exited at ${port}`, code, signal);
                if (extraTtys[port] === term) extraTtys[port] = null;
            };
            term.onopened = pid => signale.success(`TTY ${port} connected (PID ${pid})`);
            extraTtys[port] = term;
            return "SUCCESS: "+port;
        }
    });

    // Backend support for theme and keyboard hotswitch
    let themeOverride = null;
    let kbOverride = null;
    ipc.on("getThemeOverride", (e, arg) => {
        if (!isTrustedRenderer(e)) return;
        e.sender.send("getThemeOverride", themeOverride);
    });
    ipc.on("getKbOverride", (e, arg) => {
        if (!isTrustedRenderer(e)) return;
        e.sender.send("getKbOverride", kbOverride);
    });
    ipc.on("setThemeOverride", (e, arg) => {
        if (!isTrustedRenderer(e)) return;
        if (typeof arg === "string" && /^[a-zA-Z0-9_-]+$/.test(arg) && fs.existsSync(path.join(themesDir, arg + ".json"))) themeOverride = arg;
    });
    ipc.on("setKbOverride", (e, arg) => {
        if (!isTrustedRenderer(e)) return;
        if (typeof arg === "string" && /^[a-zA-Z0-9_-]+$/.test(arg) && fs.existsSync(path.join(kblayoutsDir, arg + ".json"))) kbOverride = arg;
    });
    if (smoke) {
        let result = 0;
        try { await require("./ghostdeck/renderer-smoke.cjs").run(win); }
        catch (error) { console.error(error); result = 1; }
        tty.onclosed = () => {};
        tty.close();
        Object.values(extraTtys).forEach(term => term?.close());
        win.destroy();
        app.exit(result);
    }
});

app.on('window-all-closed', () => {
    signale.info("All windows closed");
    app.quit();
});

app.on('before-quit', () => {
    tty?.close();
    Object.keys(extraTtys || {}).forEach(key => {
        if (extraTtys[key] !== null) {
            extraTtys[key].close();
        }
    });
    signale.complete("Shutting down...");
});

if (smokeDir) process.on("exit", () => { try { fs.rmSync(smokeDir, {recursive:true, force:true}); } catch (_) {} });
