import fs from 'fs';
import { createCanvas } from 'canvas';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');

const data = new Uint8Array(fs.readFileSync('D:/Cursor/cursorworkspace/89103Y-DS100.pdf'));
const pdf = await pdfjsLib.getDocument({
  data,
  wasmUrl: 'http://127.0.0.1:8765/',
  useWorkerFetch: true,
}).promise;

let ok = 0, fail = 0;
for (const pageNum of [1, 2, 3, 20, 25, 30, 35, 40, 45, 50]) {
  try {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 3.0 });
    const canvas = createCanvas(viewport.width, viewport.height);
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;
    fs.writeFileSync(`D:/Cursor/First-cc/check_p${pageNum}.png`, canvas.toBuffer('image/png'));
    console.log(`Page ${pageNum}: ${viewport.width}x${viewport.height} OK`);
    ok++;
  } catch(e) {
    console.log(`Page ${pageNum}: FAILED - ${e.message}`);
    fail++;
  }
}
console.log(`Done: ${ok} ok, ${fail} failed`);
