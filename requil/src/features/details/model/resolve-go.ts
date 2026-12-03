import type { ViewDef } from '@core/model';
import { getViewCapabilities, type ViewCapabilityContext } from '@features/views/view-capabilities';

import type { DetailsContext, DetailsGo } from './details-model.types';
import { isEntityShownByData } from './shown-entities';

const DEFAULT_ATTRIBUTE = 'data-go';

export type ResolvedGo = { go: DetailsGo; label: string; isShown: boolean; hidden: { on: string; off: string } };

const findView = (context: DetailsContext, viewId: string | undefined): ViewDef | null =>
  (viewId ? context.bundle.views.find((view) => view.id === viewId) : null) ?? null;

const viewChecks = (context: DetailsContext, view: ViewDef | null) => {
  const capabilities = view ? getViewCapabilities(view.type) : null;
  if (!view || !capabilities) return null;
  const capabilityContext: ViewCapabilityContext = { bundle: context.bundle, engine: context.engine, switchState: context.switchState, view };
  return {
    isShown: (kind: string, id: string) => capabilities.isEntityShown(capabilityContext, kind, id),
    domId: (kind: string, id: string) => capabilities.domId(capabilityContext, kind, id),
  };
};

export const resolveGo = (context: DetailsContext, kind: string, id: string): ResolvedGo => {
  const target = context.config.links[kind];
  const view = findView(context, target?.view);
  const checks = viewChecks(context, view);
  return {
    go: {
      attribute: target?.attribute ?? DEFAULT_ATTRIBUTE,
      value: checks ? checks.domId(kind, id) : id,
      kind,
      id,
      view: view?.id ?? target?.view,
    },
    label: target?.label ?? context.bundle.kinds[kind]?.name ?? kind,
    isShown: checks ? checks.isShown(kind, id) : isEntityShownByData(context, kind, id),
    hidden: target?.hidden ?? context.config.hidden,
  };
};
