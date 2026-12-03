import { useBundle, useSwitchEngine } from '@entities/project';

export const useHasConcepts = (): boolean => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  return !!bundle?.concepts.length && !!engine?.enabled;
};
