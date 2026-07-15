import fs from 'fs';
import { createCanvas } from 'canvas';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');

const data = new Uint8Array(fs.readFileSync('D:/Cursor/cursorworkspace/89103Y-DS100.pdf'));

console.log('Loading PDF...');
const pdf = await pdfjsLib.getDocument({
  data,
  wasmUrl: 'http://127.0.0.1:8765/',
  useWorkerFetch: true,
}).promise;

// Test page 3 with RED background to see if render draws anything
const page = await pdf.getPage(3);
const viewport = page.getViewport({ scale: 2.0 });
const canvas = createCanvas(viewport.width, viewport.height);
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#FF0000';
ctx.fillRect(0, 0, viewport.width, viewport.height);

await page.render({ canvasContext: ctx, viewport }).promise;

// Check if any pixel is NOT red (was drawn over)
const imageData = ctx.getImageData(0, 0, viewport.width, viewport.height);
let nonRedCount = 0;
for (let i = 0; i < imageData.data.length; i += 4) {
  const r = imageData.data[i], g = imageData.data[i+1], b = imageData.data[i+2];
  if (!(r > 250 && g < 20 && b < 20)) {
    nonRedCount++;
  }
}
const totalPixels = imageData.data.length / 4;
console.log(`Red bg test: ${nonRedCount}/${totalPixels} non-red pixels (${(nonRedCount/totalPixels*100).toFixed(2)}%)`);

fs.writeFileSync('D:/Cursor/First-cc/red_bg_page3.png', canvas.toBuffer('image/png'));
console.log('Saved red bg version');

// Now test: render to a fresh CANVAS, then check non-white pixels
const page2 = await pdf.getPage(3);
const canvas2 = createCanvas(viewport.width, viewport.height);
const ctx2 = canvas2.getContext('2d');

ctx2.fillStyle = '#FFFFFF';
ctx2.fillRect(0, 0, viewport.width, viewport.height);

await page2.render({ canvasContext: ctx2, viewport }).promise;

const id2 = ctx2.getImageData(0, 0, viewport.width, viewport.height);
let darkPixels = 0;
for (let i = 0; i < id2.data.length; i += 4) {
  const gray = id2.data[i];  // R channel (all should be same for grayscale)
  if (gray < 240) darkPixels++;
}
console.log(`White bg: ${darkPixels}/${totalPixels} dark pixels (${(darkPixels/totalPixels*100).toFixed(2)}%)`);

fs.writeFileSync('D:/Cursor/First-cc/white_bg_page3.png', canvas2.toBuffer('image/png'));
console.log('Saved white bg version');

// Test with raw pixel data to find min/max values
let minVal = 255, maxVal = 0;
for (let i = 0; i < id2.data.length; i += 4) {
  const r = id2.data[i];
  if (r < minVal) minVal = r;
  if (r > maxVal) maxVal = r;
}
console.log(`Pixel range: ${minVal}-${maxVal}`);
