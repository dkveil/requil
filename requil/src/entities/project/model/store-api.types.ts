import type { StoreApi } from 'zustand';
import type { ProjectStore } from './project-store.types';

export type StoreSet = StoreApi<ProjectStore>['setState'];

export type StoreGet = StoreApi<ProjectStore>['getState'];
