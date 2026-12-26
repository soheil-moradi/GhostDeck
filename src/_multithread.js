// Only the explicitly required local telemetry APIs are exposed to the UI.
const { ipcMain } = require("electron");
const si = require("systeminformation");
const { allowedTelemetry } = require("./security-policy.cjs");

module.exports = function registerTelemetry(isTrustedRenderer) {
    ipcMain.handle("systeminformation-call", async (event, method, ...args) => {
        if (!isTrustedRenderer(event) || !allowedTelemetry(method, args)) {
            throw new Error("Invalid telemetry request");
        }
        return si[method](...args);
    });
};
