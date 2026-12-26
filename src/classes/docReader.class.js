class DocReader {
    constructor(opts) {
        const container = document.getElementById("modal_" + opts.modalId);
        const canvas = container.querySelector(".pdf_canvas");
        const status = container.querySelector(".page_count");
        let documentTask, pdf, page = 1, renderTask, busy = false, disposed = false, zoom = 100;
        const report = error => {
            if (!disposed) status.textContent = "PDF unavailable";
            console.warn("PDF preview failed", error);
        };
        const render = async () => {
            if (!pdf || disposed || busy) return;
            busy = true;
            try {
                const current = await pdf.getPage(page);
                if (disposed) return;
                const viewport = current.getViewport({ scale: Math.min(1, 1600 / Math.max(current.view[2], current.view[3])) });
                canvas.width = Math.max(1, Math.ceil(viewport.width));
                canvas.height = Math.max(1, Math.ceil(viewport.height));
                renderTask = current.render({ canvas, canvasContext: canvas.getContext("2d"), viewport });
                await renderTask.promise;
                container.querySelector(".page_num").textContent = page;
            } catch (error) { report(error); }
            finally { busy = false; }
        };
        const move = delta => {
            if (!pdf || busy || page + delta < 1 || page + delta > pdf.numPages) return;
            page += delta;
            void render();
        };
        const changeZoom = delta => {
            zoom = Math.max(50, Math.min(200, zoom + delta));
            canvas.style.zoom = zoom + "%";
        };
        container.querySelector(".previous_page").addEventListener("click", () => move(-1));
        container.querySelector(".next_page").addEventListener("click", () => move(1));
        container.querySelector(".zoom_in").addEventListener("click", () => changeZoom(10));
        container.querySelector(".zoom_out").addEventListener("click", () => changeZoom(-10));
        const modal = window.modals[opts.modalId];
        const previousClose = modal.onclose;
        modal.onclose = () => {
            disposed = true;
            renderTask?.cancel();
            documentTask?.destroy().catch(() => {});
            previousClose?.();
        };
        (async () => {
            const fs = require("node:fs/promises");
            const { pathToFileURL } = require("node:url");
            const pdfjs = await import(pathToFileURL(require.resolve("pdfjs-dist/build/pdf.mjs")).href);
            pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(require.resolve("pdfjs-dist/build/pdf.worker.mjs")).href;
            const stat = await fs.stat(opts.path);
            if (!stat.isFile() || stat.size > 50 * 1024 * 1024) throw new Error("Preview limited to regular PDFs up to 50 MiB");
            const data = new Uint8Array(await fs.readFile(opts.path));
            if (disposed) return;
            documentTask = pdfjs.getDocument({ data, isEvalSupported: false, enableXfa: false, useSystemFonts: true });
            pdf = await documentTask.promise;
            if (disposed) return;
            status.textContent = pdf.numPages;
            await render();
        })().catch(report);
    }
}
module.exports = { DocReader };
