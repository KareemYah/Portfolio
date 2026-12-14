let libraryPromise;

// Vite emits local support assets. Their URL modules and bytes load only on demand.
const supportAssets = import.meta.glob([
  '/node_modules/pdfjs-dist/cmaps/*.bcmap',
  '/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}',
  '/node_modules/pdfjs-dist/wasm/*.wasm',
], { query: '?url', import: 'default' });
class LocalPDFData {
  async fetch({ kind, filename }) {
    const directory = { cMapUrl: 'cmaps', standardFontDataUrl: 'standard_fonts', wasmUrl: 'wasm' }[kind];
    const loader = supportAssets[`/node_modules/pdfjs-dist/${directory}/${filename}`];
    if (!loader) throw new Error('PDF support data is unavailable.');
    const response = await fetch(await loader());
    if (!response.ok) throw new Error('PDF support data could not load.');
    return new Uint8Array(await response.arrayBuffer());
  }
}
function library() {
  if (!libraryPromise) libraryPromise = Promise.all([
    import('pdfjs-dist/build/pdf.mjs'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]).then(([pdfjs, worker]) => { pdfjs.GlobalWorkerOptions.workerSrc = worker.default; return pdfjs; }).catch(error => { libraryPromise = null; throw error; });
  return libraryPromise;
}

// Full vector detail is only needed above the resolution of a web plate.
// This also supports ordinary PDFs that do not yet have a plate index.
export async function openPDF(url, signal) {
  const pdfjs = await library();
  signal.throwIfAborted();
  const task = pdfjs.getDocument({
    url, isEvalSupported: false, enableXfa: false, useSystemFonts: true,
    useWorkerFetch: false, BinaryDataFactory: LocalPDFData,
  });
  let render;
  function cancel(){render?.cancel();}
  signal.addEventListener('abort', () => {
    cancel();
    void task.destroy().catch(() => {});
  }, { once: true });
  const pdf = await task.promise;
  return {
    count: pdf.numPages,
    cancel,
    async text(number) {
      const page = await pdf.getPage(number);
      return (await page.getTextContent()).items.map(item => item.str).join(' ');
    },
    async paint(number, width, trimmed) {
      cancel();
      const page = await pdf.getPage(number);
      signal.throwIfAborted();
      const size = page.getViewport({scale: 1});
      const scale = Math.min(width / size.width, Math.sqrt(11000000 / (size.width * size.height)));
      const viewport = page.getViewport({ scale });
      const target = document.createElement('canvas');
      // Match the same inset as the indexed web plates.
      const top = trimmed && Math.round(size.height) === 1696 ? 0 : 6;
      target.width = Math.round(viewport.width - (trimmed ? 16 * scale : 0));
      target.height = Math.round(viewport.height - (trimmed ? (top + 6) * scale : 0));
      const current = page.render({canvas:target, viewport,
        transform:trimmed ? [1,0,0,1,-6*scale,-top*scale] : null});
      render = current;
      try {
        await current.promise;
        return target;
      } finally {
        if (render === current) { render = null; page.cleanup(); }
      }
    },
  };
}
