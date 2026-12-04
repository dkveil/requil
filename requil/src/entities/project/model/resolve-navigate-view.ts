import type { Bundle, ViewDef } from '@core/model';
import type { SwitchEngine, SwitchState } from '@core/switches';
import type { DetailsTarget, NavigateTarget } from './project-store.types';

export type ViewKindContext = { bundle: Bundle; engine: SwitchEngine; switchState: SwitchState; view: ViewDef };

export type ViewKindMatcher = (context: ViewKindContext, kind: string) => boolean | null;

export type NavigateContext = Omit<ViewKindContext, 'view'>;

let viewKindMatcher: ViewKindMatcher = () => null;

export const setViewKindMatcher = (matcher: ViewKindMatcher) => {
  viewKindMatcher = matcher;
};

const mentionsKind = (value: unknown, kind: string): boolean => {
  if (value === kind) return true;
  if (Array.isArray(value)) return value.some((item) => mentionsKind(item, kind));
  if (typeof value === 'object' && value !== null) return Object.entries(value).some(([key, item]) => key === kind || mentionsKind(item, kind));
  return false;
};

const configMentionsKind = ({ id: _id, name: _name, type: _type, ...config }: ViewDef, kind: string) => mentionsKind(config, kind);

export const resolveNavigateView = (views: ViewDef[], target: NavigateTarget, activeView: string, context: NavigateContext | null) => {
  if (target.view && views.some((view) => view.id === target.view)) return target.view;
  return findViewForKind(views, target.kind, context) ?? activeView;
};

export const findViewForKind = (views: ViewDef[], kind: string, context: NavigateContext | null): string | null => {
  const answers = views.map((view) => ({ view, shows: context ? viewKindMatcher({ ...context, view }, kind) : null }));
  const shown = answers.find((answer) => answer.shows === true) ?? answers.find((answer) => answer.shows == null && configMentionsKind(answer.view, kind));
  return shown?.view.id ?? null;
};

export const sameDetails = (left: DetailsTarget, right: DetailsTarget) => {
  if (!left || !right) return left === right;
  if ('special' in left || 'special' in right) return 'special' in left && 'special' in right && left.special === right.special;
  return left.kind === right.kind && left.id === right.id;
};
