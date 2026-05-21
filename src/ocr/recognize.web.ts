import type { OcrLine } from '../parser/types';

/** Web: OCR через ML Kit недоступен — используйте Android development build. */
export async function preprocessForOcr(uri: string): Promise<string> {
  return uri;
}

export async function recognizeReceiptFrames(
  _uris: string[]
): Promise<{ ocrLines: OcrLine[]; rawText: string }> {
  throw new Error(
    'Распознавание чеков доступно только в Android-приложении (development build). Откройте проект через: npx expo run:android'
  );
}
