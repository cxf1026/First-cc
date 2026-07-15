import sharp from 'sharp';
import Tesseract from 'tesseract.js';

// Test with cropped section of page 30 (which I saw had text)
// Crop center portion where text should be
const img = sharp('check_p30.png');

async function test() {
  // Try various crops to find where text is
  const w = 1785, h = 2525;

  // Try multiple crops
  const crops = [
    { name: 'top-left', left: 100, top: 100, width: 800, height: 600 },
    { name: 'top-right', left: 900, top: 100, width: 800, height: 600 },
    { name: 'center', left: 300, top: 500, width: 1200, height: 800 },
    { name: 'bottom-left', left: 100, top: 1500, width: 800, height: 600 },
    { name: 'bottom-center', left: 500, top: 1500, width: 800, height: 600 },
  ];

  for (const crop of crops) {
    console.log('\n=== Crop:', crop.name, '===');
    const buf = await img.clone()
      .extract({ left: crop.left, top: crop.top, width: crop.width, height: crop.height })
      .grayscale()
      .normalize()
      .png()
      .toBuffer();

    // Save the crop for inspection
    const fs = await import('fs');
    fs.writeFileSync(`D:/Cursor/First-cc/crop_${crop.name}.png`, buf);

    // Try OCR
    for (const lang of ['chi_sim', 'eng']) {
      const r = await Tesseract.recognize(buf, lang);
      const text = r.data.text.trim();
      if (text) {
        console.log(`${lang}:`, text.substring(0, 200));
        break;
      } else {
        console.log(`${lang}: (empty)`);
      }
    }
  }
}
test().catch(console.error);
