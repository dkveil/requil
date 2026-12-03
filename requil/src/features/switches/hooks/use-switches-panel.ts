import { useMemo } from 'react';

import {
  useBundle,
  useDetails,
  useProjectActions,
  useProjectStore,
  useShellUi,
  useSwitchEngine,
  useSwitchState,
} from '@entities/project';
import { readDetailsConfig, type SwitchesPanelConfig } from '@core/views';
import { OPEN_QUESTIONS_TARGET } from '@features/details';

import { buildSwitchesView, type SwitchesView } from '../model/build-switches-view';

export type SwitchesPanelHandlers = {
  handleSetOpen: (isOpen: boolean) => void;
  handleToggleSwitch: (id: string, isOn: boolean) => void;
  handlePickOption: (id: string) => void;
  handleToggleDetails: (id: string) => void;
  handleToggleOpenQuestions: () => void;
  handleGroupToggle: (group: string, isOpen: boolean) => void;
  handleHover: (id: string | null) => void;
};

type UseSwitchesPanelResult = { view: SwitchesView; texts: SwitchesPanelConfig; isOpen: boolean; handlers: SwitchesPanelHandlers } | null;

const sameGroups = (left: string[], right: string[]) => left.length === right.length && left.every((group, index) => group === right[index]);

export const useSwitchesPanel = (): UseSwitchesPanelResult => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const details = useDetails();
  const { panelOpen, openGroups } = useShellUi();
  const { setUi, setSwitch, setDetails, openDetails, setHoveredSwitch } = useProjectActions();

  const texts = useMemo(() => (bundle ? readDetailsConfig(bundle).switches : null), [bundle]);
  const view = useMemo(() => {
    if (!bundle || !engine?.enabled || !texts) return null;
    return buildSwitchesView({ bundle, engine, switchState, details, openGroups, texts });
  }, [bundle, engine, switchState, details, openGroups, texts]);

  if (!view || !texts || !engine) return null;
  const switchKind = engine.config?.kind ?? '';

  const handlers: SwitchesPanelHandlers = {
    handleSetOpen: (isOpen) => setUi({ panelOpen: isOpen }),
    handleToggleSwitch: (id, isOn) => setSwitch(id, isOn),
    handlePickOption: (id) => {
      setSwitch(id, true);
      const current = useProjectStore.getState().details;
      if (current && !('special' in current) && current.kind === switchKind && engine.switchView(current.id)?.choice) {
        openDetails({ kind: switchKind, id });
      }
    },
    handleToggleDetails: (id) => setDetails({ kind: switchKind, id }),
    handleToggleOpenQuestions: () => setDetails({ special: OPEN_QUESTIONS_TARGET }),
    handleGroupToggle: (group, isOpen) => {
      const current = useProjectStore.getState().ui.openGroups;
      const next = isOpen ? [...new Set([...current, group])] : current.filter((item) => item !== group);
      if (!sameGroups(current, next)) setUi({ openGroups: next });
    },
    handleHover: (id) => {
      if (useProjectStore.getState().hoveredSwitch !== id) setHoveredSwitch(id);
    },
  };

  return { view, texts, isOpen: panelOpen, handlers };
};
