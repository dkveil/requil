const DOM_PREFIX = 'bp-';

type ClassName = string | false | null | undefined;

export const toDomId = (id: string) => `${DOM_PREFIX}${id}`;

export const toDomClass = (...names: ClassName[]): string | undefined => {
  const classes = names
    .filter((name): name is string => !!name)
    .flatMap((name) => name.split(' '))
    .filter(Boolean)
    .map((name) => `${DOM_PREFIX}${name}`);
  return classes.length ? classes.join(' ') : undefined;
};

export const toDataAttribute = (name: string) => `data-${name}`;
