"use strict";
function selectDisplay(displays, primary, monitor) {
    if (monitor === undefined || monitor === null || monitor === "" || monitor === "primary") return primary;
    const index = Number(monitor);
    return Number.isInteger(index) && index >= 0 ? displays[index] || primary : primary;
}
function windowBounds(display) {
    const {x,y,width,height} = display.workArea || display.bounds;
    const w = Math.min(width, Math.max(Math.min(960,width), Math.floor(width * .88)));
    const h = Math.min(height, Math.max(Math.min(540,height), Math.floor(height * .88)));
    return {x:x+Math.floor((width-w)/2), y:y+Math.floor((height-h)/2), width:w, height:h};
}
function startupCwd(cwd, userData, home) {
    return !cwd || cwd === userData ? home : cwd;
}
module.exports = {selectDisplay, windowBounds, startupCwd};
