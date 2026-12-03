import type { Bundle } from './bundle.types';

export type RegistryEntry = { id: string; name: string; description?: string; path: string };

export type TemplateEntry = { id: string; name: string; description?: string };

export type RegistryPayload = { projects: RegistryEntry[]; templates: TemplateEntry[] };

export type Position = { x: number; y: number };

export type UiState = {
  switches: Record<string, boolean>;
  defaultsRev: number;
  activeView: string;
  panelOpen: boolean;
  openGroups: string[];
  views: Record<string, Record<string, unknown>>;
};

export type LayoutState = Record<string, { positions: Record<string, Position> }>;

export type ProjectPayload = {
  bundle: Bundle;
  ui: Partial<UiState>;
  layout: LayoutState;
  plugins: { id: string; url: string }[];
};

export type CreateProjectInput = {
  id: string;
  name: string;
  mode: 'empty' | 'template' | 'copy';
  source?: string;
};

export const STARTER_VIEW_TYPES = ['graph', 'tree', 'list', 'doc', 'html'] as const;

export type StarterViewType = (typeof STARTER_VIEW_TYPES)[number];

export type EntityAddress = { kind: string; id: string };

export type CreateViewInput = { type: StarterViewType; name: string; kinds?: string[]; source?: EntityAddress };

export type CreatedView = { id: string };

export const PROJECT_CHANGED_EVENT = 'blueprint:changed';
