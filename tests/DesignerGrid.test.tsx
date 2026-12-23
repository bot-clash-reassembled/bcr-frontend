import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Grid } from '../src/Designer/Grid';
import { BOT_PART_PROPERTIES, Part } from '../src/types';
import { GRID_SIZE } from '../src/Designer/types';

vi.mock('../src/Designer/PartCanvas', () => ({
  PartCanvas: () => <canvas />,
}));

function createPart(overrides: Record<string, unknown> = {}) {
  return {
    [BOT_PART_PROPERTIES.partNameEn]: 'Part',
    [BOT_PART_PROPERTIES.partDrawingFunction]: 'cpu_v1',
    [BOT_PART_PROPERTIES.partId]: 1,
    [BOT_PART_PROPERTIES.hitPointsMax]: 10,
    [BOT_PART_PROPERTIES.hitPointsLeft]: 10,
    ...overrides,
  } as Part;
}

function renderGrid(placedParts: Record<number, Part>, partsRegistry: Part[]) {
  const setPlacedParts = vi.fn();
  const result = render(
    <Grid
      isReadOnly={false}
      placedParts={placedParts}
      partsRegistry={partsRegistry}
      setPlacedParts={setPlacedParts}
      setHoveredPart={vi.fn()}
      onUseRandomDesignTemplate={vi.fn()}
    />,
  );
  const cells = result.container.querySelector('.grid')?.children;
  if (!cells) throw new Error('Grid cells were not rendered');

  return { ...result, cells, setPlacedParts };
}

function dropData(partListIndex: number, existingGridIndex?: number) {
  return {
    dataTransfer: {
      getData: () => JSON.stringify({ partListIndex, existingGridIndex }),
    },
  };
}

describe('Designer Grid placement interactions', () => {
  it('does not add an inventory part to an unavailable hull cell', () => {
    const { cells, setPlacedParts } = renderGrid({}, [createPart()]);

    fireEvent.drop(cells[0], dropData(0));

    expect(setPlacedParts).not.toHaveBeenCalled();
  });

  it('does not add an inventory part to an occupied cell', () => {
    const existingPart = createPart();
    const { cells, setPlacedParts } = renderGrid({ 40: existingPart }, [createPart()]);

    fireEvent.drop(cells[40], dropData(0));

    expect(setPlacedParts).not.toHaveBeenCalled();
  });

  it('applies shield coverage when a shield is dropped beside a placed part', () => {
    const neighboringPart = createPart();
    const shield = createPart({ [BOT_PART_PROPERTIES.shieldPointsCoverage]: 5 });
    const { cells, setPlacedParts } = renderGrid({ 41: neighboringPart }, [shield]);

    fireEvent.drop(cells[40], dropData(0));

    const result = setPlacedParts.mock.calls[0][0];
    expect(result[40]).not.toBe(shield);
    expect(result[41][BOT_PART_PROPERTIES.shieldPointsLeft]).toBe(5);
    expect(result[41][BOT_PART_PROPERTIES.shieldPointsMax]).toBe(5);
    expect(neighboringPart[BOT_PART_PROPERTIES.shieldPointsLeft]).toBeUndefined();
  });

  it('keeps the original part in place after an invalid move', () => {
    const originalPart = createPart();
    const { cells, setPlacedParts } = renderGrid({ 40: originalPart }, [originalPart]);

    fireEvent.drop(cells[0], dropData(0, 40));

    expect(setPlacedParts).not.toHaveBeenCalled();
    expect(originalPart[BOT_PART_PROPERTIES.partId]).toBe(1);
  });

  it('removes shield points from neighboring parts when a shield is removed', () => {
    const shield = createPart({ [BOT_PART_PROPERTIES.shieldPointsCoverage]: 5 });
    const coveredPart = createPart({
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 5,
    });
    const { cells, setPlacedParts } = renderGrid({ 40: shield, 41: coveredPart }, [shield]);

    fireEvent.doubleClick(cells[40]);

    const result = setPlacedParts.mock.calls[0][0];
    expect(result[40]).toBeUndefined();
    expect(result[41][BOT_PART_PROPERTIES.shieldPointsLeft]).toBeUndefined();
    expect(result[41][BOT_PART_PROPERTIES.shieldPointsMax]).toBeUndefined();
    expect(coveredPart[BOT_PART_PROPERTIES.shieldPointsLeft]).toBe(5);
    expect(cells).toHaveLength(GRID_SIZE * GRID_SIZE);
  });
});