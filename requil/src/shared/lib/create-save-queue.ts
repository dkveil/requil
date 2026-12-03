export type SaveOptions = { keepalive: boolean };

type SaveTask = (options: SaveOptions) => Promise<unknown>;
type SaveErrorHandler = (error: unknown) => unknown;

type PendingSave = { timer: ReturnType<typeof setTimeout>; task: SaveTask };

export const createSaveQueue = (delayMs: number, onError: SaveErrorHandler) => {
  const pending = new Map<string, PendingSave>();
  const running = new Map<string, Promise<unknown>>();

  const run = (key: string, task: SaveTask, options: SaveOptions) => {
    const previous = running.get(key) ?? Promise.resolve();
    const next = previous.then(() => task(options)).catch(onError);
    running.set(key, next);
    next.finally(() => {
      if (running.get(key) === next) running.delete(key);
    });
  };

  const cancel = (key: string) => {
    const current = pending.get(key);
    if (current) clearTimeout(current.timer);
    pending.delete(key);
  };

  const schedule = (key: string, task: SaveTask) => {
    cancel(key);
    const timer = setTimeout(() => {
      pending.delete(key);
      run(key, task, { keepalive: false });
    }, delayMs);
    pending.set(key, { timer, task });
  };

  const flush = () => {
    for (const [key, { task }] of [...pending]) {
      cancel(key);
      task({ keepalive: true }).catch(onError);
    }
  };

  return { schedule, cancel, flush };
};
