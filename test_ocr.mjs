import fs from 'fs';
import { createCanvas } from 'canvas';
import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');

const pdfPath = 'D:/Cursor/cursorworkspace/89103Y-DS100.pdf';
const data = new Uint8Array(fs.readFileSync(pdfPath));

console.log('Loading PDF...');
const pdf = await pdfjsLib.getDocument({
  data,
  wasmUrl: 'http://127.0.0.1:8765/',
  useWorkerFetch: true,
}).promise;

// Try page 3 at different scales and with different languages
for (const pageNum of [3, 5, 8, 10]) {
  console.log(`\n=== Testing Page ${pageNum} ===`);

  try {
    const page = await pdf.getPage(pageNum);

    for (const scale of [3.0, 4.0]) {
      const viewport = page.getViewport({ scale });
      const canvas = createCanvas(viewport.width, viewport.height);
      const ctx = canvas.getContext('2d');

      await page.render({ canvasContext: ctx, viewport }).promise;

      const imgPath = `D:/Cursor/First-cc/test_p${pageNum}_s${scale}.png`;
      fs.writeFileSync(imgPath, canvas.toBuffer('image/png'));
      console.log(`  Saved ${imgPath} (${viewport.width}x${viewport.height})`);
    }
  } catch (e) {
    console.error(`  Page ${pageNum} failed: ${e.message}`);
  }
}

console.log('\nDone saving test images');
