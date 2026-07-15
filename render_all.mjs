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

console.log('Total pages:', pdf.numPages);
const results = [];

for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
  try {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = createCanvas(viewport.width, viewport.height);
    const ctx = canvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport }).promise;

    // Quick analysis: count non-white pixels as a proxy for content
    const imageData = ctx.getImageData(0, 0, viewport.width, viewport.height);
    const pixels = imageData.data;
    let nonWhite = 0, total = pixels.length / 4;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      if (r < 200 || g < 200 || b < 200) nonWhite++;
    }
    const density = (nonWhite / total * 100).toFixed(1);

    results.push({ pageNum, density, status: 'OK' });
    console.log(`Page ${pageNum}: ${density}% content density`);

    // Save pages with >1% content for inspection
    if (Number(density) > 1) {
      fs.writeFileSync(`D:/Cursor/First-cc/page_${pageNum}.png`, canvas.toBuffer('image/png'));
    }
  } catch(e) {
    results.push({ pageNum, density: 'N/A', status: 'FAILED: ' + e.message });
    console.log(`Page ${pageNum}: FAILED - ${e.message}`);
  }
}

// Summary
const ok = results.filter(r => r.status === 'OK');
const failed = results.filter(r => r.status !== 'OK');
console.log(`\n=== Summary ===`);
console.log(`${ok.length} OK, ${failed.length} failed`);
if (failed.length > 0) {
  console.log('Failed pages:', failed.map(r => r.pageNum).join(', '));
}
console.log('\nContent density histogram:');
const ranges = [[0, 0.5], [0.5, 1], [1, 3], [3, 5], [5, 10], [10, 100]];
for (const [lo, hi] of ranges) {
  const count = ok.filter(r => r.density >= lo && r.density < hi).length;
  console.log(`  ${lo}-${hi}%: ${count} pages`);
}

// Save results
fs.writeFileSync('D:/Cursor/First-cc/page_analysis.json', JSON.stringify(results, null, 2));
