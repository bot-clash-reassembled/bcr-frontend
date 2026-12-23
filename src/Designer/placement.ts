import { BOT_PART_PROPERTIES, Part } from '../types';
import { GRID_SIZE, ROCKET_MASK } from './types';

function isAvailableCell(gridIndex: number) {
  if (!Number.isInteger(gridIndex) || gridIndex < 0 || gridIndex >= GRID_SIZE * GRID_SIZE) return false;

  const row = Math.floor(gridIndex / GRID_SIZE);
  const col = gridIndex % GRID_SIZE;
  return ROCKET_MASK[row]?.[col] === 1;
}

function getNeighborCellIndexes(gridIndex: number) {
  if (!Number.isInteger(gridIndex) || gridIndex < 0 || gridIndex >= GRID_SIZE * GRID_SIZE) return [];

  const row = Math.floor(gridIndex / GRID_SIZE);
  const col = gridIndex % GRID_SIZE;
  const neighbors: number[] = [];

  for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
    for (let colOffset = -1; colOffset <= 1; colOffset++) {
      if (rowOffset === 0 && colOffset === 0) continue;

      const neighborRow = row + rowOffset;
      const neighborCol = col + colOffset;
      if (neighborRow >= 0 && neighborRow < GRID_SIZE && neighborCol >= 0 && neighborCol < GRID_SIZE) {
        neighbors.push(neighborRow * GRID_SIZE + neighborCol);
      }
    }
  }

  return neighbors;
}

function withoutShieldPoints(part: Part): Part {
  const partWithoutShieldPoints = { ...part };
  delete partWithoutShieldPoints[BOT_PART_PROPERTIES.shieldPointsMax];
  delete partWithoutShieldPoints[BOT_PART_PROPERTIES.shieldPointsLeft];
  return partWithoutShieldPoints;
}

export function initializeShieldPoints(placedParts: Record<number, Part>): Record<number, Part> {
  const initializedParts = Object.fromEntries(
    Object.entries(placedParts).map(([index, part]) => [index, withoutShieldPoints(part)]),
  ) as Record<number, Part>;
  const coveredIndexes = new Set<number>();
  const shieldIndexes = Object.keys(placedParts).map(Number).sort((a, b) => a - b);

  for (const shieldIndex of shieldIndexes) {
    const coverage = placedParts[shieldIndex][BOT_PART_PROPERTIES.shieldPointsCoverage];
    if (coverage === undefined) continue;

    for (const neighborIndex of getNeighborCellIndexes(shieldIndex)) {
      const neighbor = initializedParts[neighborIndex];
      if (!neighbor || coveredIndexes.has(neighborIndex)) continue;

      initializedParts[neighborIndex] = {
        ...neighbor,
        [BOT_PART_PROPERTIES.shieldPointsMax]: coverage,
        [BOT_PART_PROPERTIES.shieldPointsLeft]: coverage,
      };
      coveredIndexes.add(neighborIndex);
    }
  }

  return initializedParts;
}

function hasShieldPoints(part: Part) {
  return part[BOT_PART_PROPERTIES.shieldPointsMax] !== undefined || part[BOT_PART_PROPERTIES.shieldPointsLeft] !== undefined;
}

export function placePart(placedParts: Record<number, Part>, gridIndex: number, part: Part): Record<number, Part> | null {
  if (!isAvailableCell(gridIndex) || placedParts[gridIndex] !== undefined) return null;

  const neighborIndexes = getNeighborCellIndexes(gridIndex);
  const neighboringParts = neighborIndexes
    .map(index => placedParts[index])
    .filter((neighbor): neighbor is Part => neighbor !== undefined);
  const neighboringShields = neighboringParts.filter(neighbor => neighbor[BOT_PART_PROPERTIES.shieldPointsCoverage] !== undefined);

  if (neighboringShields.length > 1) return null;
  if (part[BOT_PART_PROPERTIES.shieldPointsCoverage] !== undefined && neighboringParts.some(hasShieldPoints)) return null;

  const newPlacedParts = { ...placedParts };
  const newPart = withoutShieldPoints(part);
  if (neighboringShields.length === 1) {
    const coverage = neighboringShields[0][BOT_PART_PROPERTIES.shieldPointsCoverage];
    newPart[BOT_PART_PROPERTIES.shieldPointsMax] = coverage;
    newPart[BOT_PART_PROPERTIES.shieldPointsLeft] = coverage;
  }
  newPlacedParts[gridIndex] = newPart;

  const newPartCoverage = newPart[BOT_PART_PROPERTIES.shieldPointsCoverage];
  if (newPartCoverage !== undefined) {
    for (const neighborIndex of neighborIndexes) {
      const neighbor = newPlacedParts[neighborIndex];
      if (neighbor) {
        newPlacedParts[neighborIndex] = {
          ...neighbor,
          [BOT_PART_PROPERTIES.shieldPointsMax]: newPartCoverage,
          [BOT_PART_PROPERTIES.shieldPointsLeft]: newPartCoverage,
        };
      }
    }
  }

  return newPlacedParts;
}

export function removePart(placedParts: Record<number, Part>, gridIndex: number): Record<number, Part> {
  const part = placedParts[gridIndex];
  const newPlacedParts = { ...placedParts };
  delete newPlacedParts[gridIndex];

  if (part?.[BOT_PART_PROPERTIES.shieldPointsCoverage] !== undefined) {
    for (const neighborIndex of getNeighborCellIndexes(gridIndex)) {
      const neighbor = newPlacedParts[neighborIndex];
      if (neighbor) newPlacedParts[neighborIndex] = withoutShieldPoints(neighbor);
    }
  }

  return newPlacedParts;
}

export function movePart(placedParts: Record<number, Part>, sourceIndex: number, targetIndex: number): Record<number, Part> | null {
  const part = placedParts[sourceIndex];
  if (!part) return null;
  if (sourceIndex === targetIndex) return placedParts;
  if (placedParts[targetIndex] !== undefined) return null;

  const placedWithoutSource = removePart(placedParts, sourceIndex);
  return placePart(placedWithoutSource, targetIndex, withoutShieldPoints(part));
}