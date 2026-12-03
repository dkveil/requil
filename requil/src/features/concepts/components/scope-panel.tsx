import { SwitchesPanel } from '@features/switches';
import { useHasConcepts } from '../hooks/use-has-concepts';
import { ConceptsSidebar } from './concepts-sidebar';

export const ScopePanel = () => {
  const hasConcepts = useHasConcepts();
  return hasConcepts ? <ConceptsSidebar /> : <SwitchesPanel />;
};
