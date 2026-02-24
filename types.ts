
export interface ExtractedNumber {
  id: string;
  value: number;
  label: string; // The semantic label (e.g., "Total", "Tax")
  context?: string; // Additional details
  confidence: number;
  color: string;
  rect?: { x: number; y: number; width: number; height: number };
  cropUrl?: string;
}

export enum CalcMode {
  MANUAL = 'manual',
  AI = 'ai',
  REVIEW = 'review'
}

export interface CalculationHistory {
  expression: string;
  result: string;
  timestamp: number;
}
