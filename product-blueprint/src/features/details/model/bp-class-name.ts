const CLASS_PREFIX = 'bp-';

export const bpClassName = (names: string | undefined): string | undefined => {
  const classes = (names ?? '').split(/\s+/).filter(Boolean);
  return classes.length ? classes.map((name) => `${CLASS_PREFIX}${name}`).join(' ') : undefined;
};
