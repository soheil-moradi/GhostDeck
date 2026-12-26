// Native PTY integration with a test-only in-memory IPC transport; not a desktop E2E.
"use strict";
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const Module = require("node:module");
const path = require("node:path");
const ipc = new EventEmitter();
const originalLoad = Module._load;
Module._load = function (id, ...args) {
    if (id === "electron") return { ipcMain: ipc };
    return originalLoad.call(this, id, ...args);
};
let term;
(async () => {
    assert.ok(process.versions.electron, "Use Electron in Node mode");
    const { Terminal } = require("../src/classes/terminal.class.js");
    const channel = "terminal_channel-3000";
    let output = "";
    const trusted = { sender: {
        isDestroyed: () => false,
        send: (_channel, type, data) => { if (type === "Output") output += data; }
    } };
    const untrusted = { sender: { isDestroyed: () => false, send: () => { throw new Error("Unexpected untrusted reply"); } } };
    const exit = new Promise(resolve => {
        term = new Terminal({ role: "server", port: 3000, shell: "/bin/sh", params: ["-i"],
            cwd: path.resolve(__dirname), env: {...process.env, TERM:"xterm-256color"},
            isTrustedRenderer: event => event === trusted });
        term.onclosed = code => resolve(code);
    });
    ipc.emit(channel, untrusted, "Renderer startup");
    ipc.emit(channel, untrusted, "Input", "exit 23\r");
    ipc.emit(channel, trusted, "Renderer startup");
    ipc.emit(channel, trusted, "Resize", "100", "30");
    ipc.emit(channel, trusted, "Input", "printf '%s\\n' GHOSTDECK_IPC_OK; exit 0\r");
    const code = await Promise.race([exit,new Promise((_, reject) => {
        const timer=setTimeout(() => reject(new Error("IPC test timeout")), 10000); timer.unref();
    })]);
    assert.equal(code,0);
    assert.match(output,/GHOSTDECK_IPC_OK/);
    assert.equal(ipc.listenerCount(channel),0);
    assert.equal(term.wss,undefined);
    console.log("PASS: native PTY via trusted IPC; untrusted input rejected; listener cleanup");
})().catch(error => { console.error(error); process.exitCode=1; term?.close(); }).finally(() => { Module._load = originalLoad; });
