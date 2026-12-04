import { describe, expect, it } from 'vitest';
import { getCropOffsetCorrection, type CropMatrix, type CropRect } from './cropBounds';

const frame: CropRect = { left: 100, top: 100, width: 200, height: 200 };
const identity: CropMatrix = [1, 0, 0, 1, 0, 0];

describe('getCropOffsetCorrection', () => {
  it('allows a centered image that covers the frame', () => {
    const current = { left: 50, top: 50, width: 300, height: 300 };
    expect(getCropOffsetCorrection(current, frame, identity, [1, 0, 0, 1, 20, -20]))
      .toEqual({ x: 0, y: 0 });
  });

  it('pulls a zoomed-in image back so it keeps covering the frame', () => {
    const current = { left: 50, top: 50, width: 300, height: 300 };
    expect(getCropOffsetCorrection(current, frame, identity, [1, 0, 0, 1, 80, -70]))
      .toEqual({ x: -30, y: 20 });
  });

  it('allows a zoomed-out image to move inside the frame', () => {
    const current = { left: 150, top: 150, width: 100, height: 100 };
    expect(getCropOffsetCorrection(current, frame, identity, [1, 0, 0, 1, 40, -40]))
      .toEqual({ x: 0, y: 0 });
  });

  it('keeps a zoomed-out image inside the frame', () => {
    const current = { left: 150, top: 150, width: 100, height: 100 };
    expect(getCropOffsetCorrection(current, frame, identity, [1, 0, 0, 1, 80, -90]))
      .toEqual({ x: -30, y: 40 });
  });

  it('accounts for the proposed scale', () => {
    const current = { left: 50, top: 50, width: 300, height: 300 };
    // Halving the 300px image to 150px around its center fits inside the 200px frame.
    expect(getCropOffsetCorrection(current, frame, identity, [0.5, 0, 0, 0.5, 0, 0]))
      .toEqual({ x: 0, y: 0 });
    // Shifted 60px right while halved: the right edge would overflow by 35px.
    expect(getCropOffsetCorrection(current, frame, [2, 0, 0, 2, 0, 0], [1, 0, 0, 1, 60, 0]))
      .toEqual({ x: -35, y: 0 });
  });
});
