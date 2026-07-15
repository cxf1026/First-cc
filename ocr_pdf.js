const fs = require('fs');
const { createCanvas } = require('canvas');
const Tesseract = require('tesseract.js');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf');

// Set the worker source
pdfjsLib.GlobalWorkerOptions.workerSrc = require.resolve('pdfjs-dist/legacy/build/pdf.worker.js');

async function main() {
  const pdfPath = 'D:/Cursor/cursorworkspace/89103Y-DS100.pdf';
  const outputPath = 'D:/Cursor/First-cc/89103Y-DS100-OCR.txt';

  const data = new Uint8Array(fs.readFileSync(pdfPath));

  console.log('Loading PDF...');
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const numPages = pdf.numPages;
  console.log(`PDF loaded: ${numPages} pages`);

  const allText = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    console.log(`\n=== Page ${pageNum}/${numPages} ===`);

    const page = await pdf.getPage(pageNum);

    // Render at 300 DPI
    const viewport = page.getViewport({ scale: 2.0 }); // 2x = ~144 DPI
    const canvas = createCanvas(viewport.width, viewport.height);
    const ctx = canvas.getContext('2d');

    await page.render({ canvasContext: ctx, viewport }).promise;

    // Convert to image buffer
    const imgBuffer = canvas.toBuffer('image/png');

    // OCR the image
    console.log(`  Running OCR...`);
    const { data: { text } } = await Tesseract.recognize(imgBuffer, 'eng+jpn+chi_sim', {
      logger: m => {
        if (m.status === 'recognizing text') {
          process.stdout.write(`\r  OCR progress: ${Math.round(m.progress * 100)}%`);
        }
      }
    });
    console.log('');

    console.log(`  Extracted ${text.length} characters`);
    allText.push(`--- Page ${pageNum} ---\n${text}`);

    // Save intermediate progress every 5 pages
    if (pageNum % 5 === 0) {
      fs.writeFileSync(outputPath, allText.join('\n\n'), 'utf-8');
      console.log(`  Progress saved to ${outputPath}`);
    }
  }

  // Save final output
  fs.writeFileSync(outputPath, allText.join('\n\n'), 'utf-8');
  console.log(`\nDone! Output saved to: ${outputPath}`);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
