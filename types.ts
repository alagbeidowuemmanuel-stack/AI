export interface ScanResult {
  id: string;
  text: string;
  timestamp: number;
  imageUrl?: string; // Base64 thumbnail or full image
}

export enum AppState {
  IDLE = 'IDLE',
  CAMERA = 'CAMERA',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT',
  ERROR = 'ERROR'
}

export type ScannedContent = {
  text: string;
  confidence?: number;
}