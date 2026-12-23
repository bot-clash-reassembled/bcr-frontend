import { describe, expect, it, vi } from 'vitest';
import { drawPartOnCanvas } from '../src/Designer/drawing';
import { BOT_PART_PROPERTIES, Part } from '../src/types';

function createPart(overrides: Record<string, unknown> = {}) {
  return {
    [BOT_PART_PROPERTIES.partNameEn]: 'CPU',
    [BOT_PART_PROPERTIES.partDrawingFunction]: 'cpu_v1',
    [BOT_PART_PROPERTIES.hitPointsMax]: 10,
    [BOT_PART_PROPERTIES.hitPointsLeft]: 10,
    ...overrides,
  } as Part;
}

function drawPart(part: Part) {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  const canvas = {
    getContext: vi.fn().mockReturnValue(ctx),
  } as unknown as HTMLCanvasElement;

  drawPartOnCanvas(canvas, part);
  return ctx;
}

function getFillOpacity(ctx: CanvasRenderingContext2D) {
  const opacity = (ctx.fillStyle as string).match(/rgba\(255, 255, 255, ([\d.]+)\)/)?.[1];
  expect(opacity).toBeDefined();
  return Number(opacity);
}

describe('drawPartOnCanvas shield overlay', () => {
  it.each([
    ['without shield properties', {}],
    ['with only maximum shield points', { [BOT_PART_PROPERTIES.shieldPointsMax]: 10 }],
    ['with only remaining shield points', { [BOT_PART_PROPERTIES.shieldPointsLeft]: 5 }],
  ])('does not draw an overlay %s', (_description, shieldProperties) => {
    const ctx = drawPart(createPart(shieldProperties));

    expect(ctx.arc).not.toHaveBeenCalled();
  });

  it.each([
    [10, 10, 0.4],
    [5, 10, 0.22],
    [0, 10, 0.04],
    [-5, 10, 0.04],
    [15, 10, 0.4],
    [5, 0, 0.04],
  ])('draws a shield circle with opacity scaled for %s/%s points', (shieldPointsLeft, shieldPointsMax, expectedOpacity) => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.shieldPointsLeft]: shieldPointsLeft,
      [BOT_PART_PROPERTIES.shieldPointsMax]: shieldPointsMax,
    }));

    expect(ctx.arc).toHaveBeenCalledWith(50, 50, 44, 0, Math.PI * 2);
    expect(getFillOpacity(ctx)).toBeCloseTo(expectedOpacity);
    expect(ctx.fill).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it('draws the shield overlay after the damage tint', () => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.hitPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
    }));

    expect(ctx.fillRect.mock.invocationCallOrder.at(-1)).toBeLessThan(ctx.arc.mock.invocationCallOrder[0]);
  });
});