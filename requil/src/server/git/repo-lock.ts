const queues = new Map<string, Promise<unknown>>();

export const withRepoLock = <T>(root: string, run: () => Promise<T>): Promise<T> => {
  const previous = queues.get(root) ?? Promise.resolve();
  const next = previous.then(run, run);
  const settled = next.catch(() => null);
  queues.set(root, settled);
  settled.then(() => {
    if (queues.get(root) === settled) queues.delete(root);
  });
  return next;
};
