
export enum AppStatus {
  Idle,
  Simulating,
  GeneratingVideo,
  Aligning,
  Error,
}

export interface ImageFile {
  dataUrl: string;
  mimeType: string;
  base64: string;
}

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
