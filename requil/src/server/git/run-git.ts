import { execFile } from 'node:child_process';

export type GitResult = { code: number; out: string; err: string };

type RunOptions = { timeoutMs?: number };

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024;
const FAILURE_CODE = 1;

const runTool = (tool: string, cwd: string, args: string[], { timeoutMs = DEFAULT_TIMEOUT_MS }: RunOptions = {}): Promise<GitResult> =>
  new Promise((resolve) => {
    execFile(
      tool,
      args,
      { cwd, timeout: timeoutMs, maxBuffer: MAX_OUTPUT_BYTES, windowsHide: true, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } },
      (error, stdout, stderr) => {
        const code = error ? (typeof error.code === 'number' ? error.code : FAILURE_CODE) : 0;
        resolve({ code, out: String(stdout), err: String(stderr) || (error ? error.message : '') });
      },
    );
  });

export const runGit = (cwd: string, args: string[], options?: RunOptions) => runTool('git', cwd, args, options);

export const runGitHubCli = (cwd: string, args: string[], options?: RunOptions) => runTool('gh', cwd, args, options);
