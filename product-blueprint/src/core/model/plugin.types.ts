import type { ComponentType } from 'react';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type { Bundle, Entity, Evidence, Finding, ViewDef } from './bundle.types';

export type RendererProps = {
  value: unknown;
  entity?: Entity;
  bundle: Bundle;
  isOn: (item: unknown) => boolean;
  options?: Record<string, unknown>;
};

export type RendererComponent = ComponentType<RendererProps>;

export type ViewEntityTarget = { kind: string; id: string };

export type ViewNavigateTarget = ViewEntityTarget & { view?: string };

export type ViewContext = {
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  isOn: (item: unknown) => boolean;
  viewState: Record<string, unknown>;
  setViewState: (patch: Record<string, unknown>) => void;
  navigate: (target: ViewNavigateTarget) => void;
  showDetails: (target: ViewEntityTarget) => void;
  renderers: Record<string, RendererComponent>;
  findRenderer: (name: string) => RendererComponent | null;
};

export type ViewProps = { view: ViewDef; context: ViewContext };

export type ViewComponent = ComponentType<ViewProps>;

export type RuleContext = { bundle: Bundle };

export type Rule = { id: string; check: (context: RuleContext) => Finding[] };

export type ImporterRef = { plugin: string; id: string; sourceRoot: string; options?: Record<string, unknown> };

export type ImporterContext = {
  sourceRoot: string;
  options: Record<string, unknown>;
  readFile: (path: string) => Promise<string>;
  glob: (pattern: string) => Promise<string[]>;
  bundle: Bundle;
};

export type ImportedEntity = { kind: string; id: string; data: Record<string, unknown> };

export type ImportedBuiltEntity = ImportedEntity & {
  data: Record<string, unknown> & { state: 'built'; evidence: Evidence[] };
};

export type ImportMissing = { kind: string; id: string; reason?: string };

export type ImportResult = { entities: ImportedBuiltEntity[]; missing: ImportMissing[]; findings: Finding[] };

export type Importer = {
  id: string;
  title: string;
  describe: () => { reads: string[]; produces: string[] };
  run: (context: ImporterContext) => Promise<ImportResult>;
};

export type PluginLogic = {
  rules?: Rule[];
  importers?: Importer[];
};

export type PluginUi = {
  renderers?: Record<string, RendererComponent>;
  views?: Record<string, ViewComponent>;
};

export type BlueprintPlugin = { id: string } & PluginUi & PluginLogic;
