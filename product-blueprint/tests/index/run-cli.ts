import { main } from '@cli/main';

export type CliRun = { code: number; out: string };

export const runCli = async (args: string[]): Promise<CliRun> => {
  const lines: string[] = [];
  const original = { log: console.log, error: console.error };
  const capture = (...parts: unknown[]) => lines.push(parts.map(String).join(' '));
  console.log = capture;
  console.error = capture;
  try {
    const code = await main(args);
    return { code, out: lines.length ? `${lines.join('\n')}\n` : '' };
  } finally {
    console.log = original.log;
    console.error = original.error;
  }
};

export const tokens = (text: string) => Math.round(text.length / 3.5);
