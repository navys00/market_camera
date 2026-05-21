import { create } from 'zustand';
import type { ParsedReceipt } from '../parser/types';

type ScanState = {
  frameUris: string[];
  parsed: ParsedReceipt | null;
  rawOcrText: string;
  addFrame: (uri: string) => void;
  removeFrame: (index: number) => void;
  setParseResult: (parsed: ParsedReceipt, rawOcrText: string) => void;
  reset: () => void;
};

export const useScanStore = create<ScanState>((set) => ({
  frameUris: [],
  parsed: null,
  rawOcrText: '',
  addFrame: (uri) =>
    set((s) => ({ frameUris: [...s.frameUris, uri] })),
  removeFrame: (index) =>
    set((s) => ({
      frameUris: s.frameUris.filter((_, i) => i !== index),
    })),
  setParseResult: (parsed, rawOcrText) => set({ parsed, rawOcrText }),
  reset: () => set({ frameUris: [], parsed: null, rawOcrText: '' }),
}));
