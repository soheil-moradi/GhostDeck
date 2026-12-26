class Netstat {
    constructor(parentId) {
        const parent = document.getElementById(parentId);
        parent.insertAdjacentHTML("beforeend", `<div id="mod_netstat">
            <div id="mod_netstat_inner">
                <h1>REAL NETWORK<i id="mod_netstat_iname"></i></h1>
                <div id="mod_netstat_innercontainer">
                    <div><h1>LINK</h1><h2>UNKNOWN</h2></div>
                    <div><h1>LOCAL IPv4</h1><h2>—</h2></div>
                    <div><h1>PROBE</h1><h2>OFF</h2></div>
                </div>
            </div></div>`);
        this.offline = true;
        this.iface = null;
        this.geoLookup = { get: () => null };
        this.ipinfo = { ip: null, geo: null };
        this.running = false;
        const path = require("node:path");
        const fs = require("node:fs");
        const db = path.join(require("@electron/remote").app.getPath("userData"), "geoIPcache", "GeoLite2-City.mmdb");
        // Local database only; never download or extract archives at application startup.
        if (fs.existsSync(db)) require("maxmind").open(db).then(reader => { this.geoLookup = reader; }).catch(error => console.warn("GeoIP unavailable", error));
        this.updateInfo();
        this.infoUpdater = setInterval(() => this.updateInfo(), 2000);
    }
    async updateInfo() {
        if (this.running) return;
        this.running = true;
        const values = document.querySelectorAll("#mod_netstat_innercontainer h2");
        try {
            const data = await window.si.networkInterfaces();
            const usable = (Array.isArray(data) ? data : []).filter(net => net && net.operstate === "up" && !net.internal && net.ip4);
            const net = usable.find(net => net.iface === window.settings.iface) || usable[0];
            this.offline = !net;
            this.iface = net?.iface || null;
            this.internalIPv4 = net?.ip4 || null;
            document.getElementById("mod_netstat_iname").textContent = "Interface: " + (this.iface || "(offline)");
            values[0].textContent = net ? "UP" : "DOWN";
            values[1].textContent = net?.ip4 || "—";
            values[2].textContent = "OFF";
            if (net && window.settings.externalNetworkChecks === true) {
                try { values[2].textContent = Math.round(await this.ping(window.settings.pingAddr || "1.1.1.1", 80, net.ip4)) + "ms"; }
                catch (_) { values[2].textContent = "TIMEOUT"; }
            }
        } catch (error) {
            this.offline = true;
            this.iface = null;
            values[0].textContent = "UNKNOWN";
            values[1].textContent = "—";
            values[2].textContent = "—";
            console.warn("Network telemetry unavailable", error);
        } finally { this.running = false; }
    }
    ping(target, port, local) {
        return new Promise((resolve, reject) => {
            const socket = new (require("node:net").Socket)();
            const start = process.hrtime.bigint();
            socket.once("error", reject);
            socket.setTimeout(1900, () => socket.destroy(new Error("Probe timed out")));
            socket.connect({ port, host: target, localAddress: local, family: 4 }, () => {
                resolve(Number(process.hrtime.bigint() - start) / 1e6);
                socket.destroy();
            });
        });
    }
}
module.exports = { Netstat };
