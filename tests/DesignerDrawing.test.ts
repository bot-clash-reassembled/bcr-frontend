import { describe, expect, it, vi } from 'vitest';
import { drawPartOnCanvas, drawShieldOverlayOnCanvas } from '../src/Designer/drawing';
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

  it('draws the shield alone on a transparent overlay canvas', () => {
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(ctx),
    } as unknown as HTMLCanvasElement;

    drawShieldOverlayOnCanvas(canvas, createPart({
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
    }));

    expect(canvas.width).toBe(100);
    expect(canvas.height).toBe(100);
    expect(ctx.arc).toHaveBeenCalledWith(50, 50, 44, 0, Math.PI * 2);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});

describe('drawPartOnCanvas energy shield', () => {
  it('draws an enlarged angular energy shield without a housing', () => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.partDrawingFunction]: 'energy-shield_v1',
    }));

    expect(ctx.fillRect).toHaveBeenCalledWith(46, 34, 8, 26);
    expect(ctx.fillRect).toHaveBeenCalledWith(37, 44, 26, 8);
    expect(ctx.fillRect).not.toHaveBeenCalledWith(20, 20, 60, 60);
    expect(ctx.strokeRect).not.toHaveBeenCalledWith(20, 20, 60, 60);
    expect(ctx.lineTo).toHaveBeenCalledWith(76, 31);
    expect(ctx.lineTo).toHaveBeenCalledWith(50, 80);
  });

  it('draws the optional shield-points overlay over the energy-shield emblem', () => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.partDrawingFunction]: 'energy-shield_v1',
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
    }));

    expect(ctx.arc).toHaveBeenCalledWith(50, 50, 44, 0, Math.PI * 2);
    expect(ctx.arc.mock.invocationCallOrder[0]).toBeGreaterThan(ctx.fillRect.mock.invocationCallOrder.at(-1)!);
  });
});

describe('drawPartOnCanvas EMP missile', () => {
  it('draws a finned missile with a pointed nose and an EMP bolt', () => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.partDrawingFunction]: 'emp-missile_v1',
    }));

    expect(ctx.lineTo).toHaveBeenCalledWith(17, 28);
    expect(ctx.lineTo).toHaveBeenCalledWith(79, 50);
    expect(ctx.lineTo).toHaveBeenCalledWith(43, 51);
    expect(ctx.lineTo).toHaveBeenCalledWith(47, 57);
    expect(ctx.fillRect).toHaveBeenCalledWith(25, 43, 4, 14);
  });

  it('draws the optional shield overlay over the missile', () => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.partDrawingFunction]: 'emp-missile_v1',
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
    }));

    expect(ctx.arc).toHaveBeenCalledWith(50, 50, 44, 0, Math.PI * 2);
    expect(ctx.arc.mock.invocationCallOrder[0]).toBeGreaterThan(ctx.closePath.mock.invocationCallOrder.at(-1)!);
  });
});

describe('drawPartOnCanvas flak cannon', () => {
  it('draws the flak cannon body, barrel, and ammunition details', () => {
    const ctx = drawPart(createPart({
      [BOT_PART_PROPERTIES.partDrawingFunction]: 'flak-cannon_v1',
    }));

    expect(ctx.fillRect).toHaveBeenCalledWith(20, 35, 50, 30);
    expect(ctx.fillRect).toHaveBeenCalledWith(65, 30, 18, 40);
    expect(ctx.fillRect).toHaveBeenCalledWith(50, 35, 7, 30);
    expect(ctx.fillRect).toHaveBeenCalledWith(83, 40, 8, 20);
  });
});