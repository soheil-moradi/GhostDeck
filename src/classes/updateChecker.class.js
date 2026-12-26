class UpdateChecker {
    constructor() {
        // Manual version check only; no remote HTML, automatic downloads, or upstream release advertisements.
        const electron = require("electron");
        electron.ipcRenderer.send("log", "info", "GhostDeck: visit the project repository for releases.");
    }
}
module.exports = { UpdateChecker };
