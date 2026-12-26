"use strict";
(() => {
    const { missions, createEngine, createCustomEngine } = GhostDeckSimulation;
    const byId = id => document.getElementById(id);
    const locale = ["en", "fa", "ru"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "en";
    const copy = {
        en: ["UNOFFICIAL SIMULATION · SYNTHETIC DATA ONLY", "Mission", "Synthetic event log", "Start", "Next", "Reset", "Auto", "Pause"],
        fa: ["شبیه‌سازی غیررسمی · فقط داده ساختگی", "مأموریت", "رویدادهای ساختگی", "شروع", "بعدی", "بازنشانی", "خودکار", "توقف"],
        ru: ["НЕОФИЦИАЛЬНАЯ СИМУЛЯЦИЯ · СИНТЕТИЧЕСКИЕ ДАННЫЕ", "Миссия", "Учебные события", "Старт", "Далее", "Сброс", "Авто", "Пауза"]
    }[locale];
    document.documentElement.lang = locale;
    byId("simulation-label").textContent = copy[0];
    byId("mission-label").textContent = copy[1];
    byId("event-label").textContent = copy[2];
    byId("reset").textContent = copy[5];
    const select = byId("mission");
    for (const [id, mission] of Object.entries(missions)) {
        const opt = document.createElement("option");
        opt.value = id;
        opt.textContent = mission.title;
        select.append(opt);
    }
    let engine = createEngine(select.value);
    let timer = null;
    const stop = () => {
        if (timer !== null) clearInterval(timer);
        timer = null;
        byId("auto").setAttribute("aria-pressed", "false");
        byId("auto").textContent = copy[6];
    };
    const render = () => {
        const snapshot = engine.snapshot();
        byId("title").textContent = snapshot.title;
        byId("briefing").textContent = snapshot.briefing;
        byId("mission-state").textContent = snapshot.status;
        byId("next").textContent = snapshot.progress ? copy[4] : copy[3];
        byId("next").disabled = snapshot.status === "COMPLETE";
        byId("auto").disabled = snapshot.status === "COMPLETE";
        byId("progress").max = snapshot.total;
        byId("progress").value = snapshot.progress;
        const events = byId("events");
        events.replaceChildren(...snapshot.events.map(event => {
            const li = document.createElement("li");
            const label = document.createElement("b");
            label.textContent = event.type;
            li.append(label, document.createTextNode(" — " + event.text));
            return li;
        }));
        if (snapshot.status === "COMPLETE") stop();
    };
    const advance = () => { engine.advance(); render(); };
    byId("next").addEventListener("click", advance);
    byId("reset").addEventListener("click", () => { stop(); engine.reset(); render(); });
    let custom;
    select.addEventListener("change", () => { stop(); engine = select.value === "custom" ? createCustomEngine(custom) : createEngine(select.value); render(); });
    byId("import-mission").addEventListener("change", async event => {
        const status = byId("import-status");
        try {
            const file = event.target.files[0];
            if (!file) return;
            if (file.size > 65536) throw new Error("File exceeds 64 KiB");
            const candidate = JSON.parse(await file.text());
            const imported = createCustomEngine(candidate);
            stop();
            custom = candidate;
            engine = imported;
            let option = Array.from(select.options).find(opt => opt.value === "custom");
            if (!option) { option = document.createElement("option"); option.value = "custom"; select.append(option); }
            option.textContent = imported.snapshot().title;
            select.value = "custom";
            status.textContent = "Synthetic mission loaded";
            render();
        } catch (_) { status.textContent = "Invalid synthetic JSON"; }
        finally { event.target.value = ""; }
    });
    byId("auto").addEventListener("click", () => {
        if (timer !== null) return stop();
        timer = setInterval(advance, 1800);
        byId("auto").textContent = copy[7];
        byId("auto").setAttribute("aria-pressed", "true");
        advance();
    });
    window.addEventListener("pagehide", stop);
    stop();
    render();
})();
