import type { Bundle, ViewDef } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';

export type ViewCapabilityContext = {
  bundle: Bundle;
  engine: SwitchEngine;
  switchState: SwitchState;
  view: ViewDef;
};

export type ViewCapabilities = {
  isEntityShown: (context: ViewCapabilityContext, kind: string, id: string) => boolean;
  domId: (context: ViewCapabilityContext, kind: string, id: string) => string;
  showsKind?: (context: ViewCapabilityContext, kind: string) => boolean;
};

const capabilitiesByType = new Map<string, ViewCapabilities>();

export const registerViewCapabilities = (type: string, capabilities: ViewCapabilities) => {
  capabilitiesByType.set(type, capabilities);
};

export const getViewCapabilities = (type: string): ViewCapabilities | null => capabilitiesByType.get(type) ?? null;
