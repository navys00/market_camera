import TextRecognition from '@react-native-ml-kit/text-recognition';
import * as ImageManipulator from 'expo-image-manipulator';
import { APP_CONFIG } from '../config/defaults';
import type { OcrLine } from '../parser/types';

export async function preprocessForOcr(uri: string): Promise<string> {
  const manipulated = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width: APP_CONFIG.maxImageSidePx } }],
    {
      compress: APP_CONFIG.jpegQuality,
      format: ImageManipulator.SaveFormat.JPEG,
    }
  );
  return manipulated.uri;
}

export async function recognizeReceiptFrames(
  uris: string[]
): Promise<{ ocrLines: OcrLine[]; rawText: string }> {
  const ocrLines: OcrLine[] = [];
  const textParts: string[] = [];

  for (let frameIndex = 0; frameIndex < uris.length; frameIndex++) {
    const processed = await preprocessForOcr(uris[frameIndex]);
    const result = await TextRecognition.recognize(processed);

    const blocks = result.blocks ?? [];
    let lineIndex = 0;
    for (const block of blocks) {
      for (const line of block.lines ?? []) {
        const text = (line.text ?? '').trim();
        if (!text) continue;
        const y = line.frame?.top ?? lineIndex * 10;
        ocrLines.push({ text, frameIndex, lineIndex, y });
        textParts.push(text);
        lineIndex++;
      }
    }
    if (!blocks.length && result.text) {
      result.text.split('\n').forEach((text, lineIndex) => {
        const t = text.trim();
        if (!t) return;
        ocrLines.push({ text: t, frameIndex, lineIndex });
        textParts.push(t);
      });
    }
  }

  return { ocrLines, rawText: textParts.join('\n') };
}
