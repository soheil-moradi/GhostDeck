class GhostDeckControls {
    constructor({settingsDir, shellContainer}) {
        const fs = require("node:fs");
        const path = require("node:path");
        const { presets, profile, effectFor } = require("./ghostdeck/agency.cjs");
        const { simulationDocument } = require("./ghostdeck/simulation-document.cjs");
        const config = path.join(settingsDir, "agency.json");
        let saved;
        try { saved = JSON.parse(fs.readFileSync(config, "utf8")); } catch (_) {}
        let current = profile(saved);
        let mode = "normal";
        let frame;
        const labels = {
            en: { normal: "Normal", simulation: "Simulation", agency: "Agency", sound: "Effects", custom: "Agency name", language: "Language", accent: "Accent", real: "REAL TERMINAL · SYSTEM · NETWORK", unofficial: "UNOFFICIAL / FICTIONAL PROFILE", station: "GHOSTDECK" },
            fa: { normal: "عادی", simulation: "شبیه‌سازی", agency: "سازمان", sound: "صدا", custom: "نام سازمان", language: "زبان", accent: "رنگ", real: "ترمینال، سیستم و شبکه واقعی", unofficial: "هویت خیالی / غیررسمی", station: "GHOSTDECK" },
            ru: { normal: "Обычный", simulation: "Симуляция", agency: "Профиль", sound: "Звук", custom: "Название", language: "Язык", accent: "Цвет", real: "РЕАЛЬНЫЙ ТЕРМИНАЛ · СИСТЕМА · СЕТЬ", unofficial: "НЕОФИЦИАЛЬНЫЙ / ВЫМЫШЛЕННЫЙ ПРОФИЛЬ", station: "GHOSTDECK" }
        };
        const root = document.createElement("div");
        root.id = "ghostdeck-controls";
        root.innerHTML = `<div class="gd-toolbar">
            <strong class="gd-brand">GHOSTDECK</strong>
            <span class="gd-call" aria-hidden="true"></span>
            <div class="gd-modes" role="group" aria-label="Workstation mode">
                <button type="button" data-mode="normal"></button>
                <button type="button" data-mode="simulation"></button>
            </div>
            <button type="button" class="gd-settings-toggle" aria-expanded="false" aria-controls="gd-profile"></button>
        </div>
        <div class="gd-status"><span class="gd-real"></span><span class="gd-disclaimer"></span></div>
        <div id="gd-profile" class="gd-profile" hidden>
            <label><span data-label="agency"></span><select class="gd-agencies"></select></label>
            <label class="gd-custom" hidden><span data-label="custom"></span><input type="text" maxlength="48"></label>
            <label><span data-label="accent"></span><input class="gd-accent" type="color"></label>
            <label><span data-label="language"></span><select class="gd-language"><option value="en">English</option><option value="fa">فارسی</option><option value="ru">Русский</option></select></label>
            <label class="gd-sound"><input type="checkbox"><span data-label="sound"></span></label>
            <span class="gd-save-status" role="status"></span>
        </div>
        <div class="gd-simulation" hidden></div>`;
        shellContainer.insertBefore(root, shellContainer.querySelector("#main_shell_tabs"));
        const select = root.querySelector(".gd-agencies");
        for (const [id, item] of Object.entries(presets)) {
            const option = document.createElement("option");
            option.value = id;
            option.textContent = item.name;
            select.append(option);
        }
        const panel = root.querySelector("#gd-profile");
        const sim = root.querySelector(".gd-simulation");
        const sound = root.querySelector(".gd-sound input");
        const custom = root.querySelector(".gd-custom input");
        const modeButtons = root.querySelectorAll("[data-mode]");
        const settingsToggle = root.querySelector(".gd-settings-toggle");
        const save = () => {
            const status = root.querySelector(".gd-save-status");
            try {
                const temp = config + ".tmp";
                fs.writeFileSync(temp, JSON.stringify(current, null, 2), { mode: 0o600 });
                fs.renameSync(temp, config);
                status.textContent = "";
            } catch (error) { status.textContent = "Could not save profile"; console.warn(error); }
        };
        const fit = () => requestAnimationFrame(() => window.term?.[window.currentTerm]?.fit());
        new ResizeObserver(fit).observe(shellContainer.querySelector("#main_shell_innercontainer"));
        const apply = () => {
            const t = labels[current.locale];
            root.lang = current.locale;
            root.dir = current.locale === "fa" ? "rtl" : "ltr";
            document.body.style.setProperty("--gd-accent", current.accent);
            root.querySelector(".gd-call").textContent = current.callSign + " / " + current.name;
            root.querySelector(".gd-real").textContent = t.real;
            root.querySelector(".gd-disclaimer").textContent = t.unofficial;
            root.querySelector(".gd-settings-toggle").textContent = t.agency + " ▾";
            root.querySelectorAll("[data-label]").forEach(el => { el.textContent = t[el.dataset.label]; });
            select.value = current.id;
            root.querySelector(".gd-accent").value = current.accent;
            root.querySelector(".gd-language").value = current.locale;
            root.querySelector(".gd-custom").hidden = current.id !== "custom";
            custom.value = current.id === "custom" ? current.name : "";
            sound.checked = current.sound;
            for (const button of modeButtons) {
                button.textContent = t[button.dataset.mode];
                button.setAttribute("aria-pressed", String(mode === button.dataset.mode));
            }
            // Agency changes the workstation accents, never its telemetry or terminal input.
            const rgb = current.accent.match(/[0-9a-f]{2}/gi).map(n => parseInt(n, 16));
            ["r", "g", "b"].forEach((key, i) => document.documentElement.style.setProperty("--color_" + key, rgb[i]));
            if (window.theme) {
                ["r", "g", "b"].forEach((key, i) => { window.theme[key] = rgb[i]; });
                window.theme.terminal.foreground = current.accent;
                window.theme.terminal.cursor = current.accent;
                Object.assign(window.theme.colors, {r:rgb[0],g:rgb[1],b:rgb[2]});
                if (window.theme.globe) Object.assign(window.theme.globe, {base:current.accent,marker:current.accent,pin:current.accent,satellite:current.accent});
                const globe = window.mods?.globe?.globe;
                if (globe?.scene && globe.baseColor !== current.accent) {
                    globe.setBaseColor(current.accent);
                    globe.setMarkerColor(current.accent);
                    globe.setPinColor(current.accent);
                    globe.satelliteColor = current.accent;
                }
                for (const mod of [window.mods?.cpuinfo, window.mods?.conninfo]) {
                    for (const chart of mod?.charts || []) {
                        for (const entry of chart.seriesSet || []) entry.options.strokeStyle = current.accent;
                        if (chart.options?.grid && chart.options.grid.strokeStyle !== "transparent") chart.options.grid.strokeStyle = "rgba(" + rgb.join(",") + ",0.4)";
                        if (chart.options?.labels) chart.options.labels.fillStyle = current.accent;
                    }
                }
            }
            for (const terminal of Object.values(window.term || {})) {
                if (terminal?.term) terminal.term.options.theme = {...terminal.term.options.theme, foreground: current.accent, cursor: current.accent};
            }
        };
        const refreshFrame = () => {
            if (frame) frame.srcdoc = simulationDocument(current);
        };
        const setMode = next => {
            if (!["normal", "simulation"].includes(next)) return;
            mode = next;
            sim.hidden = mode !== "simulation";
            if (mode === "simulation" && !frame) {
                frame = document.createElement("iframe");
                frame.title = "Unofficial synthetic mission simulator";
                frame.setAttribute("sandbox", "allow-scripts");
                // Separate opaque-origin document; no preload, no Node, no network or parent message channel.
                refreshFrame();
                sim.append(frame);
            } else if (mode === "normal" && frame) {
                frame.remove();
                frame = null;
            }
            if (current.sound) {
                window.audioManager?.[effectFor(current.id)]?.play();
            }
            apply();
            fit();
        };
        modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));
        settingsToggle.addEventListener("click", () => {
            panel.hidden = !panel.hidden;
            settingsToggle.setAttribute("aria-expanded", String(!panel.hidden));
            fit();
        });
        select.addEventListener("change", () => { current = profile({ id: select.value, sound: current.sound }); apply(); save(); refreshFrame(); });
        custom.addEventListener("change", () => { current = profile({...current, name: custom.value}); apply(); save(); refreshFrame(); });
        root.querySelector(".gd-accent").addEventListener("change", event => { current = profile({...current, accent: event.target.value}); apply(); save(); refreshFrame(); });
        root.querySelector(".gd-language").addEventListener("change", event => {
            current = profile({...current, locale: event.target.value}); apply(); save();
            refreshFrame();
        });
        sound.addEventListener("change", () => { current = profile({...current, sound: sound.checked}); save(); });
        apply();
        fit();
    }
}
module.exports = { GhostDeckControls };
