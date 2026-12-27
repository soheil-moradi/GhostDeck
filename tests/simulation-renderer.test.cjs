"use strict";
// Contract test for the real bundled UI script. Browser/CSP enforcement is separately
// checked by --renderer-smoke, since a VM cannot establish Chromium isolation.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const {simulationDocument} = require("../src/ghostdeck/simulation-document.cjs");
function harness(profile = {}) {
    const html = simulationDocument(profile);
    class Element {
        constructor() {
            this.children = []; this.dataset = {}; this.handlers = {}; this.attributes = {};
            const classes = new Set();
            this.classList = {add:c=>classes.add(c), contains:c=>classes.has(c), toggle:(c,on)=>on?classes.add(c):classes.delete(c)};
        }
        append(...items) { this.children.push(...items); if (this.value === undefined && items[0]?.value) this.value = items[0].value; }
        replaceChildren(...items) { this.children = items; }
        setAttribute(k,v) { this.attributes[k] = v; }
        addEventListener(k,fn) { this.handlers[k] = fn; }
        get options() { return this.children; }
        event(k) { return this.handlers[k]?.({target:this}); }
    }
    const elements = Object.fromEntries(Array.from(html.matchAll(/id="([^"]+)"/g), m=>[m[1],new Element()]));
    const nodes = Array.from({length:4},()=>new Element());
    const body = new Element(); body.dataset.profile = html.match(/data-profile="([^"]+)"/)[1];
    const document = {body, documentElement:{}, getElementById:id=>elements[id],
        querySelectorAll:selector=>selector===".node"?nodes:[], createElement:()=>new Element(), createTextNode:text=>text};
    const intervals = new Map(); let nextTimer = 0;
    const context = vm.createContext({document, window:new Element(), setInterval:fn=>{intervals.set(++nextTimer,fn);return nextTimer;},clearInterval:id=>intervals.delete(id)});
    for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(match[1],context);
    return {elements,body,document,intervals,nodes};
}
test("bundled renderer creates mission options, advances, resets and stops auto",()=>{
    const {elements:e,body,nodes,intervals} = harness();
    assert.ok(body.classList.contains("ready"));
    assert.equal(e.mission.options.length,3);
    e.next.event("click");
    assert.equal(e.events.children.length,1);
    assert.ok(nodes[0].classList.contains("active"));
    e.reset.event("click");
    assert.equal(e.events.children.length,0);
    e.mission.value="aurora"; e.mission.event("change");
    assert.equal(e.title.textContent,"Aurora Exercise");
    e.auto.event("click");
    assert.equal(intervals.size,1);
    for(let i=0;i<4;i++) for(const fn of intervals.values()) fn();
    assert.equal(e["mission-state"].textContent,"COMPLETE");
    assert.equal(intervals.size,0);
});
test("bundled renderer applies locale and imports bounded JSON as text",async()=>{
    const {elements:e,body,document} = harness({id:"mois"});
    assert.equal(body.dataset.agency,"mois");
    assert.equal(document.documentElement.lang,"fa");
    assert.equal(document.documentElement.dir,"rtl");
    const data={title:"<img src=x onerror=alert(1)>",briefing:"Synthetic only",events:[["TEST","<script>literal</script>"]]};
    const input=e["import-mission"];
    input.files=[{size:100,text:async()=>JSON.stringify(data)}];
    await input.event("change");
    assert.equal(e.mission.options.length,4);
    assert.equal(e.title.textContent,data.title);
    e.next.event("click");
    assert.equal(e.events.children[0].children[1]," — <script>literal</script>");
    input.files=[{size:65537,text:async()=>{throw new Error("must not read");}}];
    await input.event("change");
    assert.equal(e["import-status"].textContent,"Invalid synthetic JSON");
});
