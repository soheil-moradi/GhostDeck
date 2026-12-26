(function (root, factory) {
    const api = factory();
    if (typeof module === "object" && module.exports) module.exports = api;
    else root.GhostDeckSimulation = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
    "use strict";
    const missions = Object.freeze({
        nightfall: { title: "Operation Nightfall", briefing: "Classify synthetic signals from a fictional research station.", events: [
            ["BRIEFING", "Fictional research station reports a simulated signal anomaly."],
            ["SIGNAL", "Synthetic packet marker A-04 identified at test sector 17."],
            ["ANALYSIS", "Simulated correlation completed. No live systems accessed."],
            ["COMPLETE", "Training report compiled; fictional station status normal."]
        ] },
        aurora: { title: "Aurora Exercise", briefing: "Review generated events in a simulated continuity exercise.", events: [
            ["BRIEFING", "Exercise control activates the fictional continuity plan."],
            ["ALERT", "Synthetic service health falls below the training threshold."],
            ["REVIEW", "Mock telemetry is classified for the exercise report."],
            ["COMPLETE", "Simulated incident closed. No real systems changed."]
        ] },
        lighthouse: { title: "Project Lighthouse", briefing: "Follow a fictional signal classification timeline.", events: [
            ["BRIEFING", "Training archive initialized with fictional research records."],
            ["SIGNAL", "Generated beacon pattern received in a virtual test region."],
            ["REVIEW", "Synthetic event metadata validated by exercise control."],
            ["COMPLETE", "Fictional mission archive sealed for training review."]
        ] }
    });
    function createEngine(id) {
        if (!Object.hasOwn(missions, id)) throw new Error("Unknown synthetic mission");
        return engineFor(id, missions[id]);
    }
    function engineFor(id, mission) {
        let cursor = -1;
        return Object.freeze({
            snapshot() {
                return { id, title: mission.title, briefing: mission.briefing,
                    status: cursor < 0 ? "READY" : cursor === mission.events.length - 1 ? "COMPLETE" : "ACTIVE",
                    progress: cursor + 1, total: mission.events.length,
                    events: mission.events.slice(0, cursor + 1).map(([type, text], index) => ({ sequence:index+1, type, text })) };
            },
            advance() { if (cursor < mission.events.length - 1) cursor++; return this.snapshot(); },
            reset() { cursor = -1; return this.snapshot(); }
        });
    }
    function createCustomEngine(input) {
        const validText = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
        if (!input || typeof input !== "object" || !validText(input.title, 80) ||
            !validText(input.briefing, 240) || !Array.isArray(input.events) ||
            input.events.length < 1 || input.events.length > 30 ||
            !input.events.every(event => Array.isArray(event) && event.length === 2 &&
                validText(event[0], 25) && validText(event[1], 300))) throw new Error("Invalid synthetic mission format");
        return engineFor("custom", {title:input.title,briefing:input.briefing,events:input.events.map(event => [...event])});
    }
    return { missions, createEngine, createCustomEngine };
});
