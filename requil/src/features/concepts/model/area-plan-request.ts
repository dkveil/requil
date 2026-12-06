import type { NodePlan } from '@core/concepts';
import type { AreaNodeInput } from '@core/model';

export type AreaPlanNested = { label: string; plan: string };

export type AreaPlanRequest = {
  label: string;
  entry: AreaNodeInput;
  members: AreaNodeInput[];
  nested: string[];
  steps: number;
  keepsOwn: AreaPlanNested[];
  current: NodePlan | null;
  inheritedFrom: string;
  ownPlannedBy: string;
  canSwitch: boolean;
};
