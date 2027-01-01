import { useState } from 'react';
import { FaImage } from 'react-icons/fa';
import saveFile from 'file-saver';
import html2canvas from 'html2canvas';
import { toast } from 'sonner';
import { useShallow } from 'zustand/react/shallow';
import ctWhite from '../../../../../images/brand/ct_white.svg';
import wordmarkOutlines from '../../../../../images/brand/wordmark_outlines.svg';
import { useStore } from '../../../../../store';

const EXPORT_WIDTH = 1600;
const EXPORT_HEIGHT = 1000;
const CANVAS_SCALE = 2; // Higher resolution export (2x)
const WATERMARK_PADDING = 8; // Padding from canvas edges (base pixels)
const WORDMARK_HEIGHT = 14; // Wordmark text height (base pixels)
const MAX_RETRIES = 5; // Maximum retry attempts for watermark
const RETRY_DELAY = 100; // Delay between retries in milliseconds

const EXPORT_CLASS = 'exporting-png';

// Space under the calendar so the watermark never covers it
const FOOTER_HEIGHT = (WORDMARK_HEIGHT + 2 * WATERMARK_PADDING) * CANVAS_SCALE;
const CALENDAR_HEIGHT = EXPORT_HEIGHT - FOOTER_HEIGHT;

// Calendar size in CSS pixels before it is scaled to fit the image
const EXPORT_LAYOUT_WIDTH = 1200;
const EXPORT_LAYOUT_HEIGHT =
  (EXPORT_LAYOUT_WIDTH * CALENDAR_HEIGHT) / EXPORT_WIDTH;
// Wide enough that the clone gets desktop styles, even on a phone
const EXPORT_WINDOW_WIDTH = 1280;

const EXPORT_BG = {
  light: '#ffffff',
  dark: '#121212',
} as const;

function drawCaptureLetterboxed(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  theme: 'light' | 'dark',
): void {
  const bg = EXPORT_BG[theme];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, EXPORT_WIDTH, EXPORT_HEIGHT);

  const scale = Math.min(
    EXPORT_WIDTH / source.width,
    CALENDAR_HEIGHT / source.height,
  );
  const drawW = source.width * scale;
  const drawH = source.height * scale;
  const offsetX = (EXPORT_WIDTH - drawW) / 2;
  const offsetY = (CALENDAR_HEIGHT - drawH) / 2;

  ctx.drawImage(source, offsetX, offsetY, drawW, drawH);
}

/** Lay out the cloned calendar at a fixed size, whatever the viewport is. */
function applyExportLayoutToClonedCalendar(doc: Document): void {
  const cal = doc.querySelector<HTMLElement>('.rbc-calendar');
  if (!cal) return;

  const setSize = (property: string, value: string) => {
    cal.style.setProperty(property, value, 'important');
  };
  // Phones split course codes onto two lines
  for (const br of cal.querySelectorAll('.rbc-event br')) br.replaceWith(' ');

  setSize('box-sizing', 'border-box');
  setSize('width', `${EXPORT_LAYOUT_WIDTH}px`);
  setSize('max-width', 'none');
  setSize('min-height', '0');
  setSize('height', 'auto');
  setSize('overflow', 'visible');

  // Long days don't fit the default height, so widen to keep the same shape
  const height = Math.max(cal.offsetHeight, EXPORT_LAYOUT_HEIGHT);
  const width = (height * EXPORT_WIDTH) / CALENDAR_HEIGHT;
  setSize('width', `${Math.max(width, EXPORT_LAYOUT_WIDTH)}px`);
  // A set height lets the time grid stretch to fill the image
  setSize('height', `${height}px`);

  let node: HTMLElement | null = cal.parentElement;
  for (let depth = 0; node && node !== doc.body && depth < 10; depth += 1) {
    node.style.setProperty('overflow', 'visible', 'important');
    node.style.setProperty('max-width', 'none', 'important');
    node = node.parentElement;
  }
}

const loadImage = (src: string): Promise<HTMLImageElement> =>
  fetch(src)
    .then((response) => response.blob())
    .then((blob) => {
      const dataUrl = URL.createObjectURL(blob);
      return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          URL.revokeObjectURL(dataUrl);
          resolve(img);
        };
        img.onerror = () => {
          URL.revokeObjectURL(dataUrl);
          reject(new Error(`Failed to load image: ${src}`));
        };
        img.src = dataUrl;
      });
    })
    .catch((error: unknown) => {
      throw new Error(`Failed to fetch image: ${src}`, { cause: error });
    });

const drawWatermark = async (
  ctx: CanvasRenderingContext2D,
  canvasHeight: number,
  theme: 'light' | 'dark',
): Promise<void> => {
  const logoSrc = theme === 'dark' ? ctWhite : wordmarkOutlines;
  const logoImg = await loadImage(logoSrc);

  const scaledPadding = WATERMARK_PADDING * CANVAS_SCALE;
  const scaledWordmarkHeight = WORDMARK_HEIGHT * CANVAS_SCALE;

  const wordmarkY = canvasHeight - scaledWordmarkHeight - scaledPadding;

  const logoAspectRatio = logoImg.width / logoImg.height;
  const wordmarkWidth = scaledWordmarkHeight * logoAspectRatio;
  ctx.drawImage(
    logoImg,
    scaledPadding,
    wordmarkY,
    wordmarkWidth,
    scaledWordmarkHeight,
  );
};

// Retry watermark loading to handle temporary failures
const retryWatermark = async (
  ctx: CanvasRenderingContext2D,
  canvasHeight: number,
  theme: 'light' | 'dark',
): Promise<void> => {
  let lastError: Error | undefined = undefined;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      await drawWatermark(ctx, canvasHeight, theme);
      return;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < MAX_RETRIES - 1) {
        await new Promise<void>((resolve) => {
          setTimeout(() => {
            resolve();
          }, RETRY_DELAY);
        });
      }
    }
  }
  throw lastError ?? new Error('Failed to load watermark after retries');
};

export default function PNGExportButton() {
  const { worksheetSeason, theme } = useStore(
    useShallow((state) => ({
      worksheetSeason: state.worksheetMemo.getWorksheetSeason(state),
      theme: state.theme,
    })),
  );
  const [isExporting, setIsExporting] = useState(false);

  const exportPNG = async () => {
    setIsExporting(true);
    try {
      const calendarElement =
        document.querySelector<HTMLElement>('.rbc-calendar');

      if (!calendarElement)
        throw new Error('Calendar not found. Please try again.');

      const canvas = await html2canvas(calendarElement, {
        backgroundColor: theme === 'dark' ? EXPORT_BG.dark : EXPORT_BG.light,
        scale: CANVAS_SCALE,
        logging: false,
        useCORS: true,
        windowWidth: EXPORT_WINDOW_WIDTH,
        onclone(doc) {
          doc.body.classList.add(EXPORT_CLASS);
          doc.documentElement.dataset.theme = theme;
          applyExportLayoutToClonedCalendar(doc);
        },
      });

      // Letterbox capture, then watermark
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = EXPORT_WIDTH;
      finalCanvas.height = EXPORT_HEIGHT;
      const finalCtx = finalCanvas.getContext('2d');

      if (!finalCtx) throw new Error('Failed to get canvas context.');

      drawCaptureLetterboxed(finalCtx, canvas, theme);
      await retryWatermark(finalCtx, finalCanvas.height, theme);

      await new Promise<void>((resolve, reject) => {
        finalCanvas.toBlob((blob) => {
          if (blob) {
            saveFile(blob, `${worksheetSeason}_worksheet.png`);
            toast.success('Calendar exported as PNG!');
            resolve();
          } else {
            reject(new Error('Failed to export calendar as PNG.'));
          }
        });
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error exporting calendar as PNG.';
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button type="button" onClick={exportPNG} disabled={isExporting}>
      <span style={{ height: '2rem', width: '2rem', display: 'inline-block' }}>
        <FaImage style={{ height: '1.5rem', width: '1.5rem' }} />
      </span>
      &nbsp;&nbsp;{isExporting ? 'Exporting...' : 'Download as PNG'}
    </button>
  );
}
