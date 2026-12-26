"use strict";
const presets = Object.freeze({
    ghost: { name: "Ghost Division", accent: "#70dfcf", locale: "en", callSign: "GD" },
    cia: { name: "CIA-inspired", accent: "#68a9ef", locale: "en", callSign: "CI" },
    nsa: { name: "NSA-inspired", accent: "#7ebf8b", locale: "en", callSign: "NS" },
    mois: { name: "MOIS-inspired", accent: "#d6b76c", locale: "fa", callSign: "MO" },
    mi6: { name: "MI6-inspired", accent: "#a6b9ed", locale: "en", callSign: "MI" },
    fsb: { name: "FSB-inspired", accent: "#ef8a81", locale: "ru", callSign: "FS" },
    custom: { name: "Custom agency", accent: "#dfb87a", locale: "en", callSign: "CX" }
});
const locales = ["en", "fa", "ru"];
function profile(input = {}) {
    if (!input || typeof input !== "object") input = {};
    const id = Object.hasOwn(presets, input.id) ? input.id : "ghost";
    const preset = presets[id];
    const accent = typeof input.accent === "string" && /^#[a-fA-F0-9]{6}$/.test(input.accent) ? input.accent : preset.accent;
    const name = id === "custom" && typeof input.name === "string" && input.name.trim() ?
        input.name.trim().slice(0, 48) : preset.name;
    const locale = locales.includes(input.locale) ? input.locale : preset.locale;
    return { id, name, accent, locale, callSign: preset.callSign, sound: input.sound !== false };
}
const effects = {ghost:"info",cia:"scan",nsa:"granted",mois:"expand",mi6:"panels",fsb:"alarm",custom:"info"};
const effectFor = id => effects[profile({id}).id];
module.exports = { presets, profile, locales, effectFor };
