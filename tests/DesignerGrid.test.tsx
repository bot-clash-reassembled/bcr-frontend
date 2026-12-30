import { fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Grid } from '../src/Designer/Grid';
import { PartsList } from '../src/Designer/PartsList';
import { BOT_PART_PROPERTIES, Part } from '../src/types';
import { GRID_SIZE, PartDragData } from '../src/Designer/types';

vi.mock('../src/Designer/PartCanvas', () => ({
  PartCanvas: ({ onDragStart, onDragEnd }) => <canvas draggable onDragStart={onDragStart} onDragEnd={onDragEnd} />,
}));

function createPart(overrides: Record<string, unknown> = {}) {
  return {
    [BOT_PART_PROPERTIES.partNameEn]: 'Part',
    [BOT_PART_PROPERTIES.partDrawingFunction]: 'cpu_v1',
    [BOT_PART_PROPERTIES.partId]: 1,
    [BOT_PART_PROPERTIES.partCategory]: 'ap',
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
      dragData={null}
      setDragData={vi.fn()}
      setPlacedParts={setPlacedParts}
      setHoveredPart={vi.fn()}
      onUseRandomDesignTemplate={vi.fn()}
    />,
  );
  const cells = result.container.querySelector('.grid')?.children;
  if (!cells) throw new Error('Grid cells were not rendered');

  return { ...result, cells, setPlacedParts };
}

function renderDesigner(placedParts: Record<number, Part>, partsRegistry: Part[]) {
  const setPlacedParts = vi.fn();
  const DesignerHarness = () => {
    const [dragData, setDragData] = useState<PartDragData | null>(null);

    return (
      <>
        <PartsList
          partsRegistry={partsRegistry}
          setHoveredPart={vi.fn()}
          onInventoryPartDoubleClick={vi.fn()}
          onPartDragStart={(partListIndex) => setDragData({ partListIndex })}
          onPartDragEnd={() => setDragData(null)}
        />
        <Grid
          isReadOnly={false}
          placedParts={placedParts}
          partsRegistry={partsRegistry}
          dragData={dragData}
          setDragData={setDragData}
          setPlacedParts={setPlacedParts}
          setHoveredPart={vi.fn()}
          onUseRandomDesignTemplate={vi.fn()}
        />
        <button
          data-testid="unknown-drag"
          draggable
          onDragStart={(event) => {
            const unknownDrag: PartDragData = { partListIndex: 99 };
            event.dataTransfer.setData('application/json', JSON.stringify(unknownDrag));
            setDragData(unknownDrag);
          }}
          onDragEnd={() => setDragData(null)}
        />
      </>
    );
  };

  const result = render(<DesignerHarness />);
  const cells = result.container.querySelector('.grid')?.children;
  const inventoryCanvas = result.container.querySelector('.w-20 canvas');
  if (!cells || !inventoryCanvas) throw new Error('Designer parts and grid cells were not rendered');

  return { ...result, cells, inventoryCanvas, setPlacedParts };
}

function dropData(partListIndex: number, existingGridIndex?: number) {
  return {
    dataTransfer: {
      getData: () => JSON.stringify({ partListIndex, existingGridIndex }),
    },
  };
}

function createDragDataTransfer() {
  const values: Record<string, string> = {};
  return {
    setData: (type: string, value: string) => { values[type] = value; },
    getData: (type: string) => values[type] ?? '',
  };
}

describe('Designer Grid placement interactions', () => {
  it('does not add an inventory part to an unavailable hull cell', () => {
    const { cells, setPlacedParts } = renderGrid({}, [createPart()]);

    fireEvent.drop(cells[0], dropData(0));

    expect(setPlacedParts).not.toHaveBeenCalled();
  });

  it('shows a red cross for an inventory shield that would overlap existing shield points', () => {
    const placedShield = createPart({ [BOT_PART_PROPERTIES.shieldPointsCoverage]: 5 });
    const coveredPart = createPart({
      [BOT_PART_PROPERTIES.partId]: 2,
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 5,
    });
    const draggedShield = createPart({ [BOT_PART_PROPERTIES.shieldPointsCoverage]: 8 });
    const { cells, inventoryCanvas } = renderDesigner({ 40: placedShield, 41: coveredPart }, [draggedShield]);

    fireEvent.dragStart(inventoryCanvas, { dataTransfer: createDragDataTransfer() });
    fireEvent.dragOver(cells[50]);

    expect(cells[50]).toHaveTextContent('✕');
  });

  it('does not show a red cross for a legal inventory drop and clears hover on drag end', () => {
    const { cells, inventoryCanvas } = renderDesigner({}, [createPart()]);

    fireEvent.dragStart(inventoryCanvas, { dataTransfer: createDragDataTransfer() });
    fireEvent.dragOver(cells[80]);
    expect(cells[80]).not.toHaveTextContent('✕');

    fireEvent.dragEnd(inventoryCanvas);
    expect(cells[80]).not.toHaveTextContent('✕');
  });

  it('shows a red cross for occupied, unavailable, and missing-registry targets', () => {
    const { cells, inventoryCanvas, getByTestId } = renderDesigner({ 40: createPart() }, [createPart()]);
    const dataTransfer = createDragDataTransfer();

    fireEvent.dragStart(inventoryCanvas, { dataTransfer });
    fireEvent.dragOver(cells[0]);
    expect(cells[0]).toHaveTextContent('✕');
    fireEvent.dragOver(cells[40]);
    expect(cells[40]).toHaveTextContent('✕');

    fireEvent.dragEnd(inventoryCanvas);
    fireEvent.dragStart(getByTestId('unknown-drag'), { dataTransfer: createDragDataTransfer() });
    fireEvent.dragOver(cells[80]);
    expect(cells[80]).toHaveTextContent('✕');
  });

  it('shows a red cross when moving a grid part would enter overlapping shield coverage', () => {
    const firstShield = createPart({ [BOT_PART_PROPERTIES.shieldPointsCoverage]: 5 });
    const secondShield = createPart({ [BOT_PART_PROPERTIES.partId]: 2, [BOT_PART_PROPERTIES.shieldPointsCoverage]: 7 });
    const coveredPart = createPart({
      [BOT_PART_PROPERTIES.partId]: 3,
      [BOT_PART_PROPERTIES.shieldPointsLeft]: 5,
      [BOT_PART_PROPERTIES.shieldPointsMax]: 5,
    });
    const { cells } = renderDesigner({ 40: firstShield, 42: secondShield, 49: coveredPart }, [firstShield, secondShield, coveredPart]);
    const gridCanvas = cells[49].querySelector('canvas');

    if (!gridCanvas) throw new Error('Expected grid part canvas');
    fireEvent.dragStart(gridCanvas, { dataTransfer: createDragDataTransfer() });
    fireEvent.dragOver(cells[41]);

    expect(cells[41]).toHaveTextContent('✕');
  });

  it('allows a legal grid move and applies it when dropped', () => {
    const part = createPart();
    const { cells, setPlacedParts } = renderDesigner({ 40: part }, [part]);
    const gridCanvas = cells[40].querySelector('canvas');
    const dataTransfer = createDragDataTransfer();

    if (!gridCanvas) throw new Error('Expected grid part canvas');
    fireEvent.dragStart(gridCanvas, { dataTransfer });
    fireEvent.dragOver(cells[80]);
    expect(cells[80]).not.toHaveTextContent('✕');

    fireEvent.drop(cells[80], { dataTransfer });

    expect(setPlacedParts).toHaveBeenCalledWith(expect.objectContaining({ 80: expect.any(Object) }));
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