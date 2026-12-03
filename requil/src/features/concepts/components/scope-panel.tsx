import { useBundle, useSwitchEngine } from '@entities/project';
import { SwitchesPanel } from '@features/switches';
import { ConceptsSidebar } from './concepts-sidebar';

export const ScopePanel = () => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const hasConcepts = !!bundle?.concepts.length && !!engine?.enabled;
  return hasConcepts ? <ConceptsSidebar /> : <SwitchesPanel />;
};
