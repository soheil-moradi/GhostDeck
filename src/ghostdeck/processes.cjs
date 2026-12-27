"use strict";

exports.groupProcesses = function groupProcesses(list) {
    const groups = new Map();
    for (const proc of [...list].sort((a,b) => a.pid - b.pid)) {
        const group = groups.get(proc.name);
        if (!group) groups.set(proc.name, {...proc});
        else {
            group.cpu += proc.cpu;
            group.mem += proc.mem;
        }
    }
    return [...groups.values()];
};
