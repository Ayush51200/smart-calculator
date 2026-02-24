
import Tesseract from 'tesseract.js';
import { ExtractedNumber } from '../types';

/**
 * Optimizes the crop for OCR by upscaling and normalizing contrast.
 */
const optimizeCrop = (canvas: HTMLCanvasElement): string => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.toDataURL();

  const buffer = document.createElement('canvas');
  const bCtx = buffer.getContext('2d')!;
  
  // High-performance upscaling for OCR
  const scale = 2.5;
  buffer.width = canvas.width * scale;
  buffer.height = canvas.height * scale;

  bCtx.fillStyle = 'white';
  bCtx.fillRect(0, 0, buffer.width, buffer.height);
  
  // Professional-grade image processing for Tesseract
  // High contrast and grayscale is best for black ink on white paper
  bCtx.filter = 'grayscale(1) contrast(300%) brightness(110%)';
  bCtx.drawImage(canvas, 0, 0, buffer.width, buffer.height);
  
  return buffer.toDataURL('image/png', 0.9);
};

export const extractNumbersLocally = async (
  imageSource: string | HTMLCanvasElement,
  isStrip: boolean = true,
  onProgress?: (progress: number) => void
): Promise<ExtractedNumber[]> => {
  try {
    const sourceToUse = imageSource instanceof HTMLCanvasElement 
      ? optimizeCrop(imageSource)
      : imageSource;

    const worker = await Tesseract.createWorker('eng', 1, {
      logger: m => {
        if (m.status === 'recognizing' && onProgress) {
          onProgress(Math.round(m.progress * 100));
        }
      },
    });

    // Whitelist only numbers and period for decimal points
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789.',
      tessedit_pageseg_mode: isStrip ? '7' as any : '3' as any,
    });

    const { data: { text, words } } = await worker.recognize(sourceToUse);
    await worker.terminate();

    const colors = ['#6366f1', '#e11d48', '#d97706', '#059669', '#7c3aed', '#db2777'];

    if (isStrip) {
      // Remove everything except numbers and the FIRST decimal point found
      const digits = text.match(/\d+(\.\d+)?/);
      const valStr = digits ? digits[0] : "";
      const val = parseFloat(valStr);
      
      if (!isNaN(val)) {
        return [{
          id: `strip-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          value: val,
          label: "Selected Amount",
          confidence: 0.99,
          color: colors[0]
        }];
      }
      return [];
    }

    // Auto Scan Logic (Full Image)
    const results: ExtractedNumber[] = [];
    words.forEach((word, idx) => {
      // Look for strings that look like prices
      const valStr = word.text.replace(/[^0-9.]/g, '');
      const val = parseFloat(valStr);
      // Basic sanity check: must be a number with at least one digit
      if (!isNaN(val) && valStr.length > 0 && word.confidence > 50) {
        results.push({
          id: `auto-${Date.now()}-${idx}`,
          value: val,
          label: "Detected",
          confidence: word.confidence / 100,
          color: colors[results.length % colors.length],
          rect: {
            x: word.bbox.x0,
            y: word.bbox.y0,
            width: word.bbox.x1 - word.bbox.x0,
            height: word.bbox.y1 - word.bbox.y0
          }
        });
      }
    });

    return results;
  } catch (error) {
    console.error("OCR Pipeline Error:", error);
    return [];
  }
};
