export type RepoSource = { url: string; name: string; gitHubRepo: string | null };

const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);
const ALLOWED_PROTOCOLS = new Set(['https:', 'ssh:', 'file:']);
const GITHUB_SHORTHAND = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+$/;
const SCP_LIKE = /^([A-Za-z0-9][A-Za-z0-9._-]*)@([A-Za-z0-9][A-Za-z0-9.-]*):(.+)$/;
const SAFE_HOST = /^[A-Za-z0-9][A-Za-z0-9.-]*$/;
const UNSAFE_CHARACTERS = /[\s\u0000-\u001f\u007f]/;
const FALLBACK_NAME = 'repository';
const SUPPORTED_FORMS = 'use https://host/owner/repo, ssh://git@host/owner/repo, git@host:owner/repo, owner/repo (GitHub) or a file:// URL';

const repoName = (pathname: string) => {
  const last = pathname.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? '';
  const name = last.replace(/\.git$/i, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[.-]+/, '');
  return name || FALLBACK_NAME;
};

const fromShorthand = (value: string): RepoSource => ({
  url: `https://github.com/${value.replace(/\.git$/i, '')}.git`,
  name: repoName(value),
  gitHubRepo: value.replace(/\.git$/i, ''),
});

const fromScpLike = (value: string, host: string, pathPart: string): RepoSource | string => {
  if (pathPart.startsWith('-')) return `invalid repository path in "${value}"`;
  return { url: value, name: repoName(pathPart), gitHubRepo: GITHUB_HOSTS.has(host.toLowerCase()) ? value : null };
};

const fromUrl = (value: string): RepoSource | string => {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch (error) {
    return `"${value}" is not a valid URL; ${SUPPORTED_FORMS}`;
  }
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return `unsupported protocol "${parsed.protocol}"; ${SUPPORTED_FORMS}`;
  if (parsed.protocol !== 'file:' && !SAFE_HOST.test(parsed.hostname)) return `invalid host in "${value}"`;
  if (parsed.username.startsWith('-')) return `invalid user in "${value}"`;
  const name = repoName(decodeURIComponent(parsed.pathname));
  return { url: value, name, gitHubRepo: GITHUB_HOSTS.has(parsed.hostname.toLowerCase()) ? value : null };
};

export const parseRepoSource = (input: string): RepoSource | string => {
  const value = input.trim();
  if (!value) return 'a repository URL is required';
  if (value.startsWith('-')) return 'the repository URL must not start with "-"';
  if (UNSAFE_CHARACTERS.test(value)) return 'the repository URL must not contain spaces or control characters';
  if (value.includes('://')) return fromUrl(value);
  const scp = SCP_LIKE.exec(value);
  if (scp) return fromScpLike(value, scp[2] ?? '', scp[3] ?? '');
  if (GITHUB_SHORTHAND.test(value)) return fromShorthand(value);
  return `unsupported repository URL "${value}"; ${SUPPORTED_FORMS}`;
};
