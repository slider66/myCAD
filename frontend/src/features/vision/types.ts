export interface Point {
  x: number;
  y: number;
}

export type Contour = Point[];

export interface VisionState {
  originalImage: string | null; // URL.createObjectURL
  processed: boolean;
  contours: Contour[];
  imageWidth: number;
  imageHeight: number;
  calibrationPoints: [Point | null, Point | null];
  calibrationDistance: number | null; // User input in mm or cm
  scaleFactor: number | null; // calculated
  method: 'gemini' | 'opencv' | null;
  mode: 'technical' | 'artistic';
}

export interface APIProcessResponse {
  width: number;
  height: number;
  contours: Contour[];
  method: 'gemini' | 'opencv';
}
