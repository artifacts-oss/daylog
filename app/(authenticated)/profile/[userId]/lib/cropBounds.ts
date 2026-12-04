export type CropRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type CropMatrix = [number, number, number, number, number, number];

const clampAxis = (center: number, size: number, frameStart: number, frameSize: number) => {
  // Larger than the frame: the image must cover it. Smaller: it must stay inside it.
  const a = frameStart + size / 2;
  const b = frameStart + frameSize - size / 2;
  return Math.min(Math.max(center, Math.min(a, b)), Math.max(a, b));
};

/**
 * Returns the translation correction that keeps the image (with the proposed matrix)
 * covering the crop frame when zoomed in, or inside it when zoomed out.
 * `current` is the image's on-screen rect under `oldMatrix`; only non-rotated matrices are supported.
 */
export const getCropOffsetCorrection = (
  current: CropRect,
  frame: CropRect,
  oldMatrix: CropMatrix,
  matrix: CropMatrix,
) => {
  const oldScale = Math.hypot(oldMatrix[0], oldMatrix[1]);
  const scale = Math.hypot(matrix[0], matrix[1]);
  const width = (current.width / oldScale) * scale;
  const height = (current.height / oldScale) * scale;
  const centerX = current.left + current.width / 2 + matrix[4] - oldMatrix[4];
  const centerY = current.top + current.height / 2 + matrix[5] - oldMatrix[5];

  return {
    x: clampAxis(centerX, width, frame.left, frame.width) - centerX,
    y: clampAxis(centerY, height, frame.top, frame.height) - centerY,
  };
};
