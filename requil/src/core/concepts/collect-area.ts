export type Area<T> = { members: T[]; nested: T[] };

type CollectAreaParams<T> = {
  entry: T;
  childrenOf: (node: T) => T[];
  isBoundary?: (node: T) => boolean;
};

const NEVER = () => false;

export const collectArea = <T extends { id: string }>({ entry, childrenOf, isBoundary = NEVER }: CollectAreaParams<T>): Area<T> => {
  const seen = new Set<string>();
  const members: T[] = [];
  const nested: T[] = [];
  const visit = (node: T) => {
    if (seen.has(node.id)) return;
    seen.add(node.id);
    members.push(node);
    for (const child of childrenOf(node)) {
      if (!isBoundary(child)) visit(child);
      else if (!seen.has(child.id)) {
        seen.add(child.id);
        nested.push(child);
      }
    }
  };
  visit(entry);
  return { members, nested };
};
