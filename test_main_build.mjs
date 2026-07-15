// Polyfill DOMMatrix before importing pdfjs
import { DOMMatrix } from 'domexception';
globalThis.DOMMatrix = DOMMatrix;

import fs from 'fs';
import { createCanvas } from 'canvas';
import * as pdfjsLib from 'pdfjs-dist/build/pdf.mjs';

// Use the legacy worker which doesn't need DOMMatrix
pdfjsLib.GlobalWorkerOptions.workerSrc = import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');

const data = new Uint8Array(fs.readFileSync('D:/Cursor/cursorworkspace/89103Y-DS100.pdf'));

console.log('Loading PDF...');
const pdf = await pdfjsLib.getDocument({
  data,
  wasmUrl: 'http://127.0.0.1:8765/',
  useWorkerFetch: true,
}).promise;

console.log('Pages:', pdf.numPages);

// Test page 3
const page = await pdf.getPage(3);
const viewport = page.getViewport({ scale: 2.0 });
const canvas = createCanvas(viewport.width, viewport.height);
const ctx = canvas.getContext('2d');

// Red background test
ctx.fillStyle = '#FF0000';
ctx.fillRect(0, 0, viewport.width, viewport.height);

await page.render({ canvasContext: ctx, viewport }).promise;

// Check non-red pixels
const imageData = ctx.getImageData(0, 0, viewport.width, viewport.height);
let nonRed = 0;
for (let i = 0; i < imageData.data.length; i += 4) {
  if (imageData.data[i] < 250 || imageData.data[i+1] > 20) nonRed++;
}
console.log('Non-red pixels:', nonRed, '/', imageData.data.length/4);

fs.writeFileSync('D:/Cursor/First-cc/main_build_test.png', canvas.toBuffer('image/png'));
console.log('Saved');
