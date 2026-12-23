import { describe, expect, it } from 'vitest';
import { BOT_PART_PROPERTIES, Part } from '../src/types';
import { initializeShieldPoints, movePart, placePart, removePart } from '../src/Designer/placement';

const coverage = BOT_PART_PROPERTIES.shieldPointsCoverage;
const shieldMax = BOT_PART_PROPERTIES.shieldPointsMax;
const shieldLeft = BOT_PART_PROPERTIES.shieldPointsLeft;

function createPart(overrides: Record<string, unknown> = {}) {
  return {
    [BOT_PART_PROPERTIES.partNameEn]: 'Part',
    [BOT_PART_PROPERTIES.partDrawingFunction]: 'cpu_v1',
    [BOT_PART_PROPERTIES.hitPointsMax]: 10,
    [BOT_PART_PROPERTIES.hitPointsLeft]: 10,
    ...overrides,
  } as Part;
}

describe('Designer part placement', () => {
  it('initializes shield points for occupied neighbors without mutating the loaded design', () => {
    const shield = createPart({ [coverage]: 7 });
    const coveredPart = createPart();
    const placedParts = { 40: shield, 41: coveredPart };

    const result = initializeShieldPoints(placedParts);

    expect(result[41][shieldLeft]).toBe(7);
    expect(result[41][shieldMax]).toBe(7);
    expect(placedParts[41]).toBe(coveredPart);
    expect(coveredPart[shieldLeft]).toBeUndefined();
  });

  it('initializes zero coverage and stays within the grid boundary', () => {
    const placedParts = {
      4: createPart({ [coverage]: 0 }),
      3: createPart(),
      5: createPart(),
      12: createPart(),
      13: createPart(),
      14: createPart(),
      21: createPart(),
    };

    const result = initializeShieldPoints(placedParts);

    for (const index of [3, 5, 12, 13, 14]) {
      expect(result[index][shieldLeft]).toBe(0);
      expect(result[index][shieldMax]).toBe(0);
    }
    expect(result[21][shieldLeft]).toBeUndefined();
  });

  it('preserves all parts and resolves legacy overlapping coverage by lowest grid index', () => {
    const firstShield = createPart({ [coverage]: 3 });
    const secondShield = createPart({ [coverage]: 8 });
    const coveredPart = createPart();
    const placedParts = { 40: secondShield, 38: firstShield, 39: coveredPart };

    const result = initializeShieldPoints(placedParts);

    expect(Object.keys(result)).toHaveLength(3);
    expect(result[39][shieldLeft]).toBe(3);
    expect(result[39][shieldMax]).toBe(3);
    expect(result[40]).toBeDefined();
    expect(result[38]).toBeDefined();
  });
  it('applies shield coverage to all eight occupied neighboring cells', () => {
    const neighboringParts: Record<number, Part> = {};
    for (const index of [30, 31, 32, 39, 41, 48, 49, 50]) {
      neighboringParts[index] = createPart();
    }
    const shield = createPart({ [coverage]: 7 });

    const result = placePart(neighboringParts, 40, shield);

    expect(result).not.toBeNull();
    for (const index of [30, 31, 32, 39, 41, 48, 49, 50]) {
      expect(result?.[index][shieldLeft]).toBe(7);
      expect(result?.[index][shieldMax]).toBe(7);
    }
    expect(neighboringParts[30][shieldLeft]).toBeUndefined();
  });

  it('limits coverage at grid boundaries without wrapping to another row', () => {
    const neighboringParts = Object.fromEntries([3, 5, 12, 13, 14].map(index => [index, createPart()])) as Record<number, Part>;
    const result = placePart(neighboringParts, 4, createPart({ [coverage]: 3 }));

    expect(result).not.toBeNull();
    expect(Object.keys(result ?? {}).map(Number).sort((a, b) => a - b)).toEqual([3, 4, 5, 12, 13, 14]);
    for (const index of [3, 5, 12, 13, 14]) {
      expect(result?.[index][shieldMax]).toBe(3);
    }
  });

  it('applies a zero-valued shield coverage property', () => {
    const result = placePart({ 41: createPart() }, 40, createPart({ [coverage]: 0 }));

    expect(result?.[41][shieldLeft]).toBe(0);
    expect(result?.[41][shieldMax]).toBe(0);
  });

  it('applies coverage whether the shield or covered part is placed first', () => {
    const shield = createPart({ [coverage]: 6 });
    const coveredPart = createPart();
    const shieldFirst = placePart({ 40: shield }, 41, coveredPart);
    const partFirst = placePart({ 41: coveredPart }, 40, shield);

    expect(shieldFirst?.[41][shieldLeft]).toBe(6);
    expect(shieldFirst?.[41][shieldMax]).toBe(6);
    expect(partFirst?.[41][shieldLeft]).toBe(6);
    expect(partFirst?.[41][shieldMax]).toBe(6);
  });

  it('rejects a shield placement that would overwrite existing shield points', () => {
    const firstShield = placePart({}, 40, createPart({ [coverage]: 5 }));
    const coveredPart = placePart(firstShield!, 41, createPart());
    const result = placePart(coveredPart!, 42, createPart({ [coverage]: 9 }));

    expect(result).toBeNull();
  });

  it('rejects adding a part in the shared coverage area of two shields', () => {
    const firstShield = placePart({}, 40, createPart({ [coverage]: 5 }));
    const secondShield = placePart(firstShield!, 42, createPart({ [coverage]: 9 }));
    const result = placePart(secondShield!, 41, createPart());

    expect(secondShield).not.toBeNull();
    expect(result).toBeNull();
  });

  it('removes shield points from parts adjacent to a removed shield', () => {
    const shield = placePart({ 41: createPart() }, 40, createPart({ [coverage]: 5 }));
    const result = removePart(shield!, 40);

    expect(result[40]).toBeUndefined();
    expect(result[41][shieldLeft]).toBeUndefined();
    expect(result[41][shieldMax]).toBeUndefined();
    expect(shield?.[41][shieldLeft]).toBe(5);
  });

  it('moves a shield atomically, removing old coverage and applying new coverage', () => {
    const placedParts = placePart({ 41: createPart(), 58: createPart() }, 40, createPart({ [coverage]: 5 }));
    const result = movePart(placedParts!, 40, 59);

    expect(result?.[40]).toBeUndefined();
    expect(result?.[41][shieldMax]).toBeUndefined();
    expect(result?.[59][coverage]).toBe(5);
    expect(result?.[58][shieldLeft]).toBe(5);
    expect(placedParts?.[41][shieldLeft]).toBe(5);
    expect(placedParts?.[58][shieldLeft]).toBeUndefined();
  });

  it('leaves the design unchanged when a move targets an unavailable or occupied cell', () => {
    const placedParts = { 40: createPart(), 41: createPart() };

    expect(movePart(placedParts, 40, 0)).toBeNull();
    expect(movePart(placedParts, 40, 41)).toBeNull();
    expect(placedParts[40]).toBeDefined();
    expect(placedParts[41]).toBeDefined();
  });

  it('rejects placements outside the hull or into an occupied cell', () => {
    const part = createPart();

    expect(placePart({}, 0, part)).toBeNull();
    expect(placePart({ 40: part }, 40, createPart())).toBeNull();
  });

  it('does not alter the input design or part registry objects', () => {
    const libraryPart = createPart({ [coverage]: 4 });
    const neighbor = createPart();
    const existing = { 41: neighbor };

    const result = placePart(existing, 40, libraryPart);

    expect(existing[41]).toBe(neighbor);
    expect(neighbor[shieldMax]).toBeUndefined();
    expect(libraryPart[shieldMax]).toBeUndefined();
    expect(result?.[41]).not.toBe(neighbor);
    expect(result?.[40]).not.toBe(libraryPart);
  });
});