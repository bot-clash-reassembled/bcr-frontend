import {Part} from "../types";

export const GRID_SIZE = 9;

export const ROCKET_MASK = [
    [0,0,0,0,1,0,0,0,0],
    [0,0,0,1,1,1,0,0,0],
    [0,0,0,1,1,1,0,0,0],
    [0,0,1,1,1,1,1,0,0],
    [0,0,1,1,1,1,1,0,0],
    [0,0,1,1,1,1,1,0,0],
    [0,0,1,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1],
];

export interface PartDragData {
    partListIndex: number,
    existingGridIndex?: number,
}

export interface ApiDesignTemplate {
    name: string;
    parts: Record<number, Part>;
}
