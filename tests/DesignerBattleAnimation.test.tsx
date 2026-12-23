import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Grid } from '../src/Designer/Grid';
import { BOT_PART_PROPERTIES, Part } from '../src/types';

vi.mock('../src/Designer/PartCanvas', () => ({
  PartCanvas: ({ part, animateShieldOverlay }) => (
    <canvas
      data-testid={`part-${part[BOT_PART_PROPERTIES.partId]}`}
      data-shield-pop={animateShieldOverlay ? 'true' : 'false'}
    />
  ),
}));

function createPart(id: number, overrides: Record<string, unknown> = {}) {
  return {
    [BOT_PART_PROPERTIES.partNameEn]: 'Part',
    [BOT_PART_PROPERTIES.partDrawingFunction]: 'cpu_v1',
    [BOT_PART_PROPERTIES.partId]: id,
    [BOT_PART_PROPERTIES.hitPointsMax]: 10,
    [BOT_PART_PROPERTIES.hitPointsLeft]: 10,
    ...overrides,
  } as Part;
}

function renderGrid(placedParts: Record<number, Part>, isExploringBattleResult = true, strictMode = false) {
  const grid = (
    <Grid
      isReadOnly
      isExploringBattleResult={isExploringBattleResult}
      placedParts={placedParts}
      partsRegistry={[]}
      dragData={null}
      setDragData={vi.fn()}
      setPlacedParts={vi.fn()}
      setHoveredPart={vi.fn()}
      onUseRandomDesignTemplate={vi.fn()}
    />
  );

  return render(strictMode ? <StrictMode>{grid}</StrictMode> : grid);
}

function stubAnimationFrame() {
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Designer battle result shield pop animation', () => {
  it.each([
    ['partially depleted shields', { [BOT_PART_PROPERTIES.shieldPointsLeft]: 5, [BOT_PART_PROPERTIES.shieldPointsMax]: 10 }, true],
    ['empty shields', { [BOT_PART_PROPERTIES.shieldPointsLeft]: 0, [BOT_PART_PROPERTIES.shieldPointsMax]: 10 }, true],
    ['full shields', { [BOT_PART_PROPERTIES.shieldPointsLeft]: 10, [BOT_PART_PROPERTIES.shieldPointsMax]: 10 }, false],
    ['missing shield properties', {}, false],
    ['missing maximum', { [BOT_PART_PROPERTIES.shieldPointsLeft]: 5 }, false],
    ['missing remaining points', { [BOT_PART_PROPERTIES.shieldPointsMax]: 10 }, false],
  ])('pops %s only when both values exist and the shield is depleted', (_description, shieldProps, shouldPop) => {
    stubAnimationFrame();
    const { getByTestId } = renderGrid({
      40: createPart(1, { ...shieldProps, [BOT_PART_PROPERTIES.hitPointsLeft]: 10 }),
    });

    expect(getByTestId('part-1')).toHaveAttribute('data-shield-pop', String(shouldPop));
  });

  it('does not pop shields outside battle-result mode', () => {
    const { getByTestId } = renderGrid({
      40: createPart(1, {
        [BOT_PART_PROPERTIES.shieldPointsLeft]: 1,
        [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
      }),
    }, false);

    expect(getByTestId('part-1')).toHaveAttribute('data-shield-pop', 'false');
  });

  it('starts damaged explosions after the shield pop and destroyed explosions afterward', () => {
    vi.useFakeTimers();
    stubAnimationFrame();
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

    renderGrid({
      40: createPart(1, {
        [BOT_PART_PROPERTIES.hitPointsLeft]: 5,
        [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
        [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
      }),
      41: createPart(2, { [BOT_PART_PROPERTIES.hitPointsLeft]: 0 }),
    });

    const delays = setTimeoutSpy.mock.calls.map(([, delay]) => delay);
    expect(delays).toEqual([600, 1000, 1400, 1800]);
  });

  it('keeps damaged explosions immediate when there is no depleted shield', () => {
    vi.useFakeTimers();
    stubAnimationFrame();
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');

    renderGrid({ 40: createPart(1, { [BOT_PART_PROPERTIES.hitPointsLeft]: 5 }) });

    expect(setTimeoutSpy.mock.calls.map(([, delay]) => delay)).toEqual([0]);
  });

  it('reschedules timers in StrictMode and cancels them on unmount', () => {
    vi.useFakeTimers();
    stubAnimationFrame();
    const { unmount } = renderGrid({
      40: createPart(1, {
        [BOT_PART_PROPERTIES.hitPointsLeft]: 5,
        [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
        [BOT_PART_PROPERTIES.shieldPointsMax]: 10,
      }),
    }, true, true);

    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });
});