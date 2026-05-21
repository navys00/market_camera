export type Unit = 'pcs' | 'kg' | 'l' | 'unknown';
export type Confidence = 'high' | 'medium' | 'low';

export type ParsedLineItem = {
  rawName: string;
  quantity?: number;
  unit?: Unit;
  lineTotal: number;
  unitPrice?: number;
  confidence: Confidence;
  sourceLineIndexes: number[];
};

export type ParsedReceipt = {
  purchaseDate?: string;
  receiptTotal?: number;
  items: ParsedLineItem[];
  warnings: string[];
};

export type OcrLine = {
  text: string;
  frameIndex: number;
  lineIndex: number;
  y?: number;
};
