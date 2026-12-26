"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");

async function main() {
    assert.ok(process.versions.electron, "Run this test with ELECTRON_RUN_AS_NODE=1 using the project's Electron binary");
    assert.notEqual(process.getuid?.(), 0, "Run as a non-root user");
    assert.equal(process.platform, "linux", "Linux baseline only");
    const pty = require(path.resolve(__dirname, "../src/node_modules/node-pty"));
    console.log(JSON.stringify({electron: process.versions.electron, node: process.versions.node, modules: process.versions.modules}));
    const terminal = pty.spawn("/bin/sh", ["-c", "printf 'GHOSTDECK_PTY_OK\\n'"], {
        name: "xterm-256color", cols: 80, rows: 24, cwd: __dirname, env: process.env
    });
    let output = "";
    await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            try { terminal.kill(); } catch (_) {}
            reject(new Error("PTY smoke test timed out"));
        }, 10000);
        terminal.onData(data => { output += data; });
        terminal.onExit(({exitCode}) => {
            clearTimeout(timer);
            try {
                assert.equal(exitCode, 0);
                assert.match(output, /GHOSTDECK_PTY_OK/);
                resolve();
            } catch (error) { reject(error); }
        });
    });
    console.log("PASS: Electron native PTY spawn, output and exit");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
