/** Structured canvas data. It is not writable until compatible readers and writer gates are deployed. */
export interface CanvasPlacement {
  xPercent: number;
  yPx: number;
  widthPercent: number;
  minHeightPx: number;
  rotation: number;
  layer: number;
}

export interface CanvasElement {
  blockId: string;
  desktop: CanvasPlacement;
  mobile?: CanvasPlacement;
}

export interface CreatorCanvasSection {
  sectionId: string;
  elements: CanvasElement[];
}

export interface CreatorCanvas {
  version: 1;
  sections: CreatorCanvasSection[];
}
