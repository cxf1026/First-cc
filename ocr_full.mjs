import fs from 'fs';
import Tesseract from 'tesseract.js';
import { pdf } from 'pdf-to-img';

const PDF_PATH = 'D:/Cursor/cursorworkspace/89103Y-DS100.pdf';
const OUTPUT_DIR = 'D:/Cursor/First-cc/ocr_output';
const OUTPUT_FILE = OUTPUT_DIR + '/extracted_text.txt';

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

async function main() {
  console.log('Loading PDF...');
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
      // Render page to image buffer
      const imgBuffer = await doc.getPage(pageNum);
      console.log(`  Rendered: ${(imgBuffer.length / 1024).toFixed(1)} KB`);

      // OCR with chi_sim (which handles both Chinese and English)
      console.log(`  Running OCR...`);
      const { data: { text } } = await Tesseract.recognize(imgBuffer, 'chi_sim', {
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
        console.log(`  Preview: ${cleaned.substring(0, 100)}...`);
      }

      allText.push(`=== Page ${pageNum} ===\n${cleaned}`);
      successCount++;

      // Save progress after each page
      fs.writeFileSync(OUTPUT_FILE, allText.join('\n\n'), 'utf-8');

      const elapsed = ((Date.now() - pageStart) / 1000).toFixed(1);
      const eta = ((Date.now() - startTime) / pageNum * (totalPages - pageNum) / 1000 / 60).toFixed(0);
      console.log(`  Done in ${elapsed}s | ${successCount} ok, ${failCount} fail | ETA: ~${eta} min remaining`);
    } catch (err) {
      console.error(`  FAILED: ${err.message}`);
      failCount++;
      allText.push(`=== Page ${pageNum} ===\n[EXTRACTION FAILED: ${err.message}]`);
      fs.writeFileSync(OUTPUT_FILE, allText.join('\n\n'), 'utf-8');
    }
  }

  // Save final
  fs.writeFileSync(OUTPUT_FILE, allText.join('\n\n'), 'utf-8');
  const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
  console.log(`\n===== DONE =====`);
  console.log(`${successCount}/${totalPages} pages extracted (${failCount} failed) in ${totalTime} min`);
  console.log(`Output: ${OUTPUT_FILE}`);

  doc.destroy();
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
