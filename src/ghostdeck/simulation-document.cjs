"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { profile } = require("./agency.cjs");
const directory = path.join(__dirname, "../simulation");
const read = file => fs.readFileSync(path.join(directory, file), "utf8");
const hash = code => "'sha256-" + crypto.createHash("sha256").update(code, "utf8").digest("base64") + "'";
function simulationDocument(input) {
    const agency = profile(input);
    const scripts = [read("engine.js"), read("interface.js")];
    const style = read("simulation.css") + "\nbody[data-agency]{--accent:" + agency.accent + "}";
    if (scripts.some(code => /<\/script/i.test(code)) || /<\/style/i.test(style)) throw new Error("Invalid bundled simulation asset");
    const policy = ["default-src 'none'", "script-src " + scripts.map(hash).join(" "), "style-src " + hash(style),
        "connect-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-src 'none'", "worker-src 'none'"].join("; ");
    return read("index.html")
        .replace("__GD_CSP__", () => policy)
        .replace("__GD_PROFILE__", () => encodeURIComponent(JSON.stringify(agency)))
        .replace("__GD_STYLE__", () => style)
        .replace("__GD_ENGINE__", () => scripts[0])
        .replace("__GD_INTERFACE__", () => scripts[1]);
}
module.exports = { simulationDocument };
