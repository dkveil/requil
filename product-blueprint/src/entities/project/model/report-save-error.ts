import { useProjectStore } from './project-store';

export const reportSaveError = (error: unknown) => useProjectStore.setState({ saveError: error instanceof Error ? error.message : String(error) });
