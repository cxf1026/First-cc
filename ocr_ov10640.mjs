import fs from 'fs';
import Tesseract from 'tesseract.js';
import { pdf } from 'pdf-to-img';

const PDF_PATH = 'D:/Cursor/cursorworkspace/OV10640-rev-1F-Product-Specification-a-CSP_Version-2-05_TIANQIN.pdf';
const OUTPUT_DIR = 'D:/Cursor/First-cc/ov10640_output';
const OUTPUT_FILE = OUTPUT_DIR + '/extracted_text.txt';

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

async function main() {
  console.log('Loading OV10640 PDF...');
  const doc = await pdf(PDF_PATH, { scale: 3 });
  const totalPages = doc.length;
  console.log(`Total pages: ${totalPages}`);

  const allText = [];
  let successCount = 0;
  let failCount = 0;
  const startTime = Date.now();

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const pageStart = Date.now();
    console.log(`\n=== Page ${pageNum}/${totalPages} ===`);

    try {
      const imgBuffer = await doc.getPage(pageNum);
      console.log(`  Rendered: ${(imgBuffer.length / 1024).toFixed(1)} KB`);

      // Save images for pages that likely have diagrams (first few + key pages)
      if (pageNum <= 15 || pageNum % 5 === 0) {
        fs.writeFileSync(`${OUTPUT_DIR}/page_${pageNum}.png`, imgBuffer);
      }

      console.log(`  Running OCR...`);
      const { data: { text } } = await Tesseract.recognize(imgBuffer, 'eng', {
        logger: m => {
          if (m.status === 'recognizing text') {
            process.stdout.write(`\r  OCR: ${Math.round(m.progress * 100)}%`);
          }
        }
      });
      console.log('');

      const cleaned = text.trim();
      console.log(`  Text: ${cleaned.length} chars`);
      if (cleaned) {
        console.log(`  Preview: ${cleaned.substring(0, 120)}...`);
      }

      allText.push(`=== Page ${pageNum} ===\n${cleaned}`);
      successCount++;

      fs.writeFileSync(OUTPUT_FILE, allText.join('\n\n'), 'utf-8');

      const elapsed = ((Date.now() - pageStart) / 1000).toFixed(1);
      const done = successCount + failCount;
      const eta = ((Date.now() - startTime) / done * (totalPages - done) / 1000 / 60).toFixed(0);
      console.log(`  Done in ${elapsed}s | ${successCount} ok, ${failCount} fail | ETA: ~${eta} min remaining`);
    } catch (err) {
      console.error(`  FAILED: ${err.message}`);
      failCount++;
      allText.push(`=== Page ${pageNum} ===\n[EXTRACTION FAILED: ${err.message}]`);
      fs.writeFileSync(OUTPUT_FILE, allText.join('\n\n'), 'utf-8');
    }
  }

  fs.writeFileSync(OUTPUT_FILE, allText.join('\n\n'), 'utf-8');
  const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
  console.log(`\n===== DONE =====`);
  console.log(`${successCount}/${totalPages} pages extracted (${failCount} failed) in ${totalTime} min`);
  console.log(`Output: ${OUTPUT_FILE}`);
  doc.destroy();
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
