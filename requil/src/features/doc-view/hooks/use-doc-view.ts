import { useMemo } from 'react';
import type { ViewDef } from '@core/model';
import { entityScope, type TemplateScope } from '@core/template';
import { createMemberReader } from '@core/concepts';
import { useBundle, useIsOn, useProjectActions, useStageHighlight, useSwitchEngine, useViewState } from '@entities/project';
import { resolveConceptColors } from '@features/concepts';
import { type DocBlock, type DocViewConfig, DocViewConfigSchema } from '@core/views';
import { createDocRuntime, type DocRuntime } from '../model/doc-runtime';
import { findSourceEntity } from '../model/doc-scope';
import { possibleEntityIds } from '../model/possible-entity-ids';

type UseDocViewResult =
  | { status: 'loading' }
  | { status: 'invalid'; error: string }
  | { status: 'ready'; config: DocViewConfig; blocks: DocBlock[]; root: TemplateScope; runtime: DocRuntime };

const EMPTY_SCOPE: TemplateScope = { value: {} };

const EMPTY_TARGETS = new Set<string>();

export const useDocView = (view: ViewDef): UseDocViewResult => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const isOn = useIsOn();
  const viewState = useViewState(view.id);
  const { setViewState, navigate } = useProjectActions();
  const highlight = useStageHighlight();
  const parsed = useMemo(() => DocViewConfigSchema.safeParse(view), [view]);
  const config = parsed.success ? parsed.data : null;

  const linkTargets = useMemo(() => {
    if (!bundle || !config?.link) return EMPTY_TARGETS;
    return possibleEntityIds(bundle, engine?.config ?? null, config.link.kind);
  }, [bundle, engine, config]);

  return useMemo<UseDocViewResult>(() => {
    if (!parsed.success) return { status: 'invalid', error: parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ') };
    if (!bundle) return { status: 'loading' };
    const { data } = parsed;
    const source = findSourceEntity(bundle, data.source.kind, data.source.id);
    const blocks = source ? data.blocks : data.empty;
    const link = data.link ?? null;
    const colors = highlight ? resolveConceptColors(bundle.concepts) : null;
    const memberOf = highlight ? createMemberReader(bundle, highlight) : null;
    const runtime = createDocRuntime({
      bundle,
      isOn,
      blocks,
      link,
      linkTargets,
      viewState,
      onLink: (id) => link && navigate({ view: link.view, kind: link.kind, id }),
      onFilter: (filterId, value) => setViewState(view.id, { [filterId]: value }),
      stageOf: memberOf
        ? (value, ancestors) => {
            const conceptId = memberOf({ data: value, ancestors });
            return conceptId ? (colors?.get(conceptId) ?? '') : null;
          }
        : null,
    });
    return { status: 'ready', config: data, blocks, root: source ? entityScope(bundle, source) : EMPTY_SCOPE, runtime };
  }, [parsed, bundle, isOn, linkTargets, viewState, navigate, setViewState, view.id, highlight]);
};
