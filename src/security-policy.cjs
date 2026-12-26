"use strict";
const TELEMETRY = new Set(["battery", "blockDevices", "chassis", "cpu", "cpuTemperature",
    "currentLoad", "fsSize", "mem", "networkConnections", "networkInterfaces", "networkStats",
    "processes", "system"]);
function allowedTelemetry(method, args) {
    return TELEMETRY.has(method) && Array.isArray(args) &&
        (args.length === 0 || (method === "networkStats" && args.length === 1 &&
         typeof args[0] === "string" && /^[a-zA-Z0-9_.:@-]{1,80}$/.test(args[0])));
}
function shellQuote(value) {
    const text = String(value);
    if (/[\r\n\x00-\x1f\x7f]/.test(text)) throw new Error("Unsupported control character in path");
    return "'" + text.replace(/'/g, "'\\''") + "'";
}
module.exports = { allowedTelemetry, shellQuote };
