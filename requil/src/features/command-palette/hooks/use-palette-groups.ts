import { useMemo } from 'react';
import { useActiveViewId, useBundle, useFindings, useLitStages, useProjectActions, useProjectId, useProjectIndex, useRegistry } from '@entities/project';
import { litPartsOf, resolveConceptColors, useMapLabels } from '@features/concepts';
import { isConceptKind, showDetails } from '@features/details';
import { requestEntityCreate } from '@features/entity-lifecycle';
import { useShellOverlays } from '@features/shortcuts';
import { useTheme } from '@shared/lib/theme';
import { buildEntityGroups } from '../model/build-entity-groups';
import { buildShellGroups } from '../model/build-shell-groups';
import { buildStageCommands } from '../model/build-stage-commands';
import type { PaletteGroup } from '../model/palette-item.types';

export const usePaletteGroups = (query: string): PaletteGroup[] => {
  const bundle = useBundle();
  const index = useProjectIndex();
  const registry = useRegistry();
  const projectId = useProjectId();
  const activeView = useActiveViewId();
  const findings = useFindings();
  const { theme, setTheme } = useTheme();
  const { navigate, setActiveView, openProject, openPage, toggleLitStage, setLitStages } = useProjectActions();
  const litStages = useLitStages();
  const mapLabels = useMapLabels();
  const openOverlay = useShellOverlays((store) => store.openOverlay);

  return useMemo(() => {
    const openEntity = ({ kind, id }: { kind: string; id: string }) => {
      openPage(null);
      if (isConceptKind(kind)) {
        showDetails({ kind, id });
        return;
      }
      navigate({ kind, id });
      if (index?.switchKind === kind) showDetails({ kind, id });
    };
    const entityGroups = index && bundle && query.trim() ? buildEntityGroups({ index, bundle, query, onOpen: openEntity, onOpenPage: openPage }) : [];
    const concepts = bundle?.concepts ?? [];
    const colors = resolveConceptColors(concepts);
    const stageCommands = buildStageCommands({
      concepts,
      litStages,
      labels: mapLabels,
      partsOf: (addresses) => litPartsOf(concepts, addresses, colors, mapLabels.notPlanned),
      onToggle: toggleLitStage,
      onClear: () => setLitStages([]),
    });
    const shellGroups = buildShellGroups({
      query,
      views: bundle?.views ?? [],
      kinds: Object.values(bundle?.kinds ?? {}),
      activeView,
      projects: registry.projects,
      activeProject: projectId,
      theme,
      findingsCount: findings.length,
      stageCommands,
      actions: {
        showView: setActiveView,
        openProject: (id) => {
          if (id !== projectId) openProject(id);
        },
        setTheme,
        openOverlay,
        createEntity: (kind) => requestEntityCreate({ kind, preset: {}, viewId: null, openAs: 'select' }),
      },
    });
    return [...entityGroups, ...shellGroups];
  }, [query, bundle, index, registry.projects, projectId, activeView, theme, findings.length, navigate, setActiveView, openProject, openPage, setTheme, openOverlay, litStages, mapLabels, toggleLitStage, setLitStages]);
};
