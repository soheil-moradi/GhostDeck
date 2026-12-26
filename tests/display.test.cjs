"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {selectDisplay,windowBounds,startupCwd}=require("../src/ghostdeck/display.cjs");
const {simulationDocument}=require("../src/ghostdeck/simulation-document.cjs");
const crypto=require("node:crypto");
test("primary display uses its own bounds even with nonzero origin",()=>{
    const left={bounds:{x:0,y:0,width:1920,height:1080}};
    const right={bounds:{x:1920,y:0,width:1920,height:1080}};
    assert.equal(selectDisplay([left,right],right,undefined),right);
    assert.equal(selectDisplay([left,right],right,"primary"),right);
    assert.equal(selectDisplay([left,right],right,0),left);
    assert.equal(selectDisplay([left,right],right,9),right);
    const b=windowBounds(right);
    assert.ok(b.x>=1920&&b.x+b.width<=3840&&b.y+b.height<=1080);
});
test("tiny displays and old default cwd are handled, custom cwd preserved",()=>{
    const b=windowBounds({workArea:{x:-800,y:0,width:800,height:480}});
    assert.equal(b.width,800);assert.equal(b.height,480);
    assert.equal(startupCwd("/config","/config","/home"),"/home");
    assert.equal(startupCwd("/work","/config","/home"),"/work");
});
test("simulation embeds all assets and exact CSP hashes, no unsafe-inline",()=>{
    const html=simulationDocument({id:"custom",name:'"><script>evil</script>',accent:"#aabbcc"});
    assert.doesNotMatch(html,/__GD_|<script>evil<\/script>|unsafe-inline|unsafe-eval/);
    assert.match(html,/connect-src 'none'/);
    const assets=[...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
    assert.equal(assets.length,3);
    for(const [,tag,body] of assets) assert.ok(html.includes("'sha256-"+crypto.createHash("sha256").update(body).digest("base64")+"'"),tag);
    assert.match(html,/--accent:#aabbcc/);
});
