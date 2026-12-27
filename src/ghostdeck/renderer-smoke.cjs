"use strict";
// Run the actual desktop renderer using Electron, not a mock DOM. No sandbox bypass.
const assert = require("node:assert/strict");
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, description, timeout = 30000) {
    const deadline = Date.now() + timeout;
    let error;
    while (Date.now() < deadline) {
        try { const value = await fn(); if (value) return value; } catch (e) { error = e; }
        await delay(150);
    }
    throw new Error("Timed out: " + description, {cause:error});
}
async function run(win) {
    const wc = win.webContents;
    const exec = code => wc.executeJavaScript(code, true);
    await until(() => exec("Boolean(window.ghostdeck && window.term?.[0]?.term && document.body.classList.contains('gd-workspace'))"), "workstation ready");
    for (const [w,h] of [[1920,1080],[1280,720]]) {
        win.setContentSize(w,h);
        await delay(450);
        const layout = await exec(`(() => {
            const out = {};
            for (const id of ['main_shell','mod_column_left','mod_column_right','filesystem','keyboard','main_shell_innercontainer']) {
                const r = document.getElementById(id).getBoundingClientRect();
                out[id] = r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
            }
            const rows = [...document.querySelectorAll("#keyboard .keyboard_row")];
            out.keyboardWidth = rows.length > 0 && rows.every(row => {
                const bounds = row.getBoundingClientRect();
                const keys = [...row.children].map(k => k.getBoundingClientRect());
                return bounds.width >= document.getElementById("keyboard").clientWidth * .98 &&
                    Math.abs(keys[0].left - bounds.left) < 2 && Math.abs(keys.at(-1).right - bounds.right) < 2 &&
                    keys.every((key,i) => key.width >= 20 && key.height >= 16 &&
                        (!i || key.left >= keys[i-1].right - .5));
            });
            return out;
        })()`);
        for (const [id,visible] of Object.entries(layout)) assert.ok(visible, "Panel outside viewport: " + id);
    }
    await exec("document.querySelector('[data-mode=simulation]').click()");
    const getFrame = () => until(async () => {
        const child = wc.mainFrame.frames.find(f => f.url === "about:srcdoc");
        return child && await child.executeJavaScript("document.body?.classList.contains('ready')") ? child : null;
    }, "sandboxed simulation ready");
    let child = await getFrame();
    const state = await child.executeJavaScript(`(async () => {
        let parentDenied = false, fetchDenied = false;
        try { void parent.document.body; } catch (_) { parentDenied = true; }
        try { await fetch('data:text/plain,simulation'); } catch (_) { fetchDenied = true; }
        return {options:document.querySelector('#mission').options.length, node:typeof require,
            process:typeof process, origin:self.origin, parentDenied, fetchDenied,
            styled:getComputedStyle(document.querySelector('main')).display === 'grid'};
    })()`);
    assert.deepEqual(state,{options:3,node:"undefined",process:"undefined",origin:"null",parentDenied:true,fetchDenied:true,styled:true});
    await child.executeJavaScript("document.querySelector('#next').click()");
    assert.equal(await child.executeJavaScript("document.querySelector('#events').children.length"),1);
    await child.executeJavaScript("document.querySelector('#reset').click()");
    assert.equal(await child.executeJavaScript("document.querySelector('#events').children.length"),0);
    await child.executeJavaScript("document.querySelector('#mission').selectedIndex=1; document.querySelector('#mission').dispatchEvent(new Event('change')); for(let i=0;i<20;i++)document.querySelector('#next').click()");
    assert.equal(await child.executeJavaScript("document.querySelector('#mission-state').textContent"),"COMPLETE");
    await exec("const a=document.querySelector('.gd-agencies'); a.value='mois'; a.dispatchEvent(new Event('change'))");
    child = await until(async () => {
        const f = await getFrame();
        return await f.executeJavaScript("document.body.dataset.agency==='mois'") ? f : null;
    }, "agency refresh");
    assert.equal(await child.executeJavaScript("document.documentElement.lang"),"fa");
    assert.equal(await child.executeJavaScript("document.documentElement.dir"),"rtl");
    assert.equal(await exec("document.querySelector('#ghostdeck-controls').dir"),"rtl");
    assert.equal(await exec("getComputedStyle(document.querySelector('#main_shell_innercontainer')).direction"),"ltr");
    assert.equal(await exec("window.term[0].term.options.theme.foreground"),"#d6b76c");
    await exec("document.querySelector('[data-mode=normal]').click()");
    assert.ok(await exec("!document.querySelector('.gd-simulation iframe') && !!window.term[0].term && !!window.fsDisp"));
    console.log("PASS: renderer viewport, mission controls, agency switch, terminal retention, opaque origin, CSP and Node isolation");
}
module.exports = {run};
