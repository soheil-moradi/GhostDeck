"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { profile, presets } = require("../src/ghostdeck/agency.cjs");
const { createEngine, missions, createCustomEngine } = require("../src/simulation/engine.js");
const { allowedTelemetry, shellQuote } = require("../src/security-policy.cjs");

test("all agencies are explicit fictional profiles with safe defaults", () => {
    assert.equal(Object.keys(presets).length, 7);
    for (const id of Object.keys(presets)) {
        const item = profile({ id });
        assert.equal(item.id, id);
        assert.match(item.accent, /^#[a-f0-9]{6}$/i);
        assert.ok(item.name);
    }
    assert.equal(profile({id:"__proto__",accent:"url(evil)",locale:"other"}).id,"ghost");
    assert.equal(profile({ id:"custom", name:"X".repeat(90), sound:false }).name.length,48);
    assert.equal(profile({ id:"custom",sound:false }).sound,false);
    assert.equal(profile(null).id,"ghost");
});
test("all missions are deterministic, finite and resettable", () => {
    for (const id of Object.keys(missions)) {
        const engine = createEngine(id);
        assert.equal(engine.snapshot().status, "READY");
        for (let i=0; i<20; i++) engine.advance();
        const end = engine.snapshot();
        assert.equal(end.status,"COMPLETE");
        assert.equal(end.progress,end.total);
        assert.equal(end.events.length,end.total);
        end.events[0].text = "changed";
        assert.notEqual(engine.snapshot().events[0].text,"changed");
        assert.equal(engine.reset().progress,0);
        assert.equal(createEngine(id).advance().progress, 1);
    }
    assert.throws(() => createEngine("constructor"), /Unknown/);
});
test("custom mission data is bounded, copied and never evaluated", () => {
    const input = {title:"Custom",briefing:"Fictional test",events:[["REVIEW","<script>literal</script>"]]};
    const engine = createCustomEngine(input);
    input.events[0][1] = "changed";
    assert.equal(engine.advance().events[0].text,"<script>literal</script>");
    assert.throws(() => createCustomEngine({...input,events:Array(31).fill(["A","B"])}));
    assert.throws(() => createCustomEngine({...input,events:[["A",{}]]}));
});
test("telemetry allowlist rejects arbitrary methods and parameters", () => {
    assert.equal(allowedTelemetry("cpu",[]),true);
    assert.equal(allowedTelemetry("networkStats",["eth0"]),true);
    assert.equal(allowedTelemetry("networkStats",["eth0; arbitrary"]),false);
    assert.equal(allowedTelemetry("networkStats",[{}]),false);
    assert.equal(allowedTelemetry("processes",["unexpected"]),false);
    assert.equal(allowedTelemetry("constructor",[]),false);
});
test("POSIX file arguments quote shell metacharacters literally", () => {
    assert.equal(shellQuote("a b"),"'a b'");
    assert.equal(shellQuote("a'b"),"'a'\\''b'");
    assert.equal(shellQuote('$(echo unintended)'), "'$(echo unintended)'");
    assert.throws(() => shellQuote("file\nname"));
});
test("simulation frame has no Node, network or parent bridge", () => {
    const controller = fs.readFileSync(path.join(__dirname,"../src/classes/ghostdeck.class.js"),"utf8");
    assert.match(controller,/setAttribute\("sandbox", "allow-scripts"\)/);
    for (const file of ["engine.js","interface.js"]) {
        const code=fs.readFileSync(path.join(__dirname,"../src/simulation",file),"utf8");
        assert.doesNotMatch(code,/\b(require\(|fetch\(|WebSocket|ipcRenderer|postMessage\(|child_process|parent\.)/);
    }
    const html=require("../src/ghostdeck/simulation-document.cjs").simulationDocument({id:"ghost"});
    assert.match(html,/connect-src 'none'/);
});

test("process grouping keeps lowest PID, sums usage and preserves the source", () => {
    const {groupProcesses} = require("../src/ghostdeck/processes.cjs");
    const list = [
        {name:"__proto__",pid:4,cpu:2,mem:3},
        {name:"shell",pid:3,cpu:1,mem:1},
        {name:"__proto__",pid:1,cpu:5,mem:7}
    ];
    const before = structuredClone(list);
    assert.deepEqual(groupProcesses(list), [{name:"__proto__",pid:1,cpu:7,mem:10},list[1]]);
    assert.deepEqual(list,before);
});
