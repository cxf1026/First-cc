import fs from 'fs';
import { createCanvas } from 'canvas';
import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = import.meta.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs');

const WASM_URL = 'http://127.0.0.1:8765/';

async function ocrPage(imageData, langs) {
  // Run OCR with each language separately and combine results
  const results = [];
  for (const lang of langs) {
    try {
      const { data: { text } } = await Tesseract.recognize(imageData, lang, {
        logger: m => {
          if (m.status === 'recognizing text') {
            process.stdout.write(`\r  OCR ${lang}: ${Math.round(m.progress * 100)}%`);
          }
        }
      });
      if (text.trim()) {
        results.push(text.trim());
      }
    } catch (e) {
      // ignore individual language failures
    }
  }
  return results.join('\n');
}

async function main() {
  const pdfPath = 'D:/Cursor/cursorworkspace/89103Y-DS100.pdf';
  const outputPath = 'D:/Cursor/First-cc/89103Y-DS100-OCR.txt';

  const data = new Uint8Array(fs.readFileSync(pdfPath));

  console.log('Loading PDF with WASM from', WASM_URL);
  const pdf = await pdfjsLib.getDocument({
    data,
    wasmUrl: WASM_URL,
    useWorkerFetch: true,
  }).promise;

  const numPages = pdf.numPages;
  console.log(`PDF loaded: ${numPages} pages`);

  const allText = [];
  let successCount = 0;
  let failCount = 0;
  const langs = ['chi_sim', 'eng']; // separate passes for each language

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    console.log(`\n=== Page ${pageNum}/${numPages} ===`);

    try {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.5 });
      const canvas = createCanvas(viewport.width, viewport.height);
      const ctx = canvas.getContext('2d');

      await page.render({ canvasContext: ctx, viewport }).promise;

      const imgBuffer = canvas.toBuffer('image/png');

      // Save sample images for debugging
      if (pageNum <= 3 || pageNum % 10 === 0) {
        fs.writeFileSync(`D:/Cursor/First-cc/debug_page_${pageNum}.png`, imgBuffer);
      }

      console.log(`  OCR (${viewport.width}x${viewport.height})...`);
      const text = await ocrPage(imgBuffer, langs);

      console.log('');
      console.log(`  Text: ${text.length} chars`);
      if (text) {
        console.log(`  Preview: ${text.substring(0, 100)}...`);
      }
      allText.push(`--- Page ${pageNum} ---\n${text}`);
      successCount++;

      fs.writeFileSync(outputPath, allText.join('\n\n'), 'utf-8');
      console.log(`  (${successCount}/${numPages} ok, ${failCount} fail)`);
    } catch (err) {
      console.error(`  FAILED: ${err.message}`);
      failCount++;
      allText.push(`--- Page ${pageNum} (FAILED: ${err.message}) ---`);
    }
  }

  fs.writeFileSync(outputPath, allText.join('\n\n'), 'utf-8');
  console.log(`\n=== Done: ${successCount}/${numPages} pages, ${failCount} failed ===`);
  console.log(`Output: ${outputPath}`);
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
