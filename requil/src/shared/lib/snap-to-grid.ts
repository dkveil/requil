import { GRID_SIZE } from '../constants/grid';

export const snapToGrid = (value: number) => Math.round(value / GRID_SIZE) * GRID_SIZE;
