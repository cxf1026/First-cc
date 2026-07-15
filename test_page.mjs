import fs from 'fs';
import { createCanvas } from 'canvas';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');

const data = new Uint8Array(fs.readFileSync('D:/Cursor/cursorworkspace/89103Y-DS100.pdf'));

const pdf = await pdfjsLib.getDocument({ data }).promise;
console.log('Pages:', pdf.numPages);

// Try page 1 and page 2
for (const pageNum of [1, 2]) {
  console.log(`\n--- Page ${pageNum} ---`);
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1.0 });
  console.log('Viewport:', viewport.width, 'x', viewport.height);

  const canvas = createCanvas(viewport.width, viewport.height);
  const ctx = canvas.getContext('2d');

  try {
    await page.render({ canvasContext: ctx, viewport }).promise;
    const buf = canvas.toBuffer('image/png');
    fs.writeFileSync(`D:/Cursor/First-cc/test_page_${pageNum}.png`, buf);
    console.log('Saved test_page_' + pageNum + '.png (' + buf.length + ' bytes)');
  } catch (e) {
    console.error('Render error:', e.message);
  }
}
