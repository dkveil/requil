import { formatAddress, parseAddress } from './address';
import type { IndexNode, TreeRow } from './index.types';
import type { NodeRegistry } from './node-registry';

const INHERITED_MARK = '^';
const WHEN_SIGN = '+';
const UNLESS_SIGN = '-';
const CLAUSE_SEPARATOR = ' ';
const ALTERNATIVE_SEPARATOR = '|';

export type Clause = string[];

export type Condition = Clause[];

const NO_CONDITION: Condition = [];

const plainLiteral = (literal: string) => (literal.endsWith(INHERITED_MARK) ? literal.slice(0, -INHERITED_MARK.length) : literal);

const clauseKey = (clause: Clause) => clause.map(plainLiteral).join(ALTERNATIVE_SEPARATOR);

const uniqueLiterals = (clause: Clause): Clause => clause.filter((literal, position) => clause.findIndex((other) => plainLiteral(other) === plainLiteral(literal)) === position);

const negated = (literal: string) => (literal.startsWith(WHEN_SIGN) ? `${UNLESS_SIGN}${literal.slice(WHEN_SIGN.length)}` : `${WHEN_SIGN}${literal.slice(UNLESS_SIGN.length)}`);

const isTautology = (clause: Clause) => {
  const plain = new Set(clause.map(plainLiteral));
  return [...plain].some((literal) => plain.has(negated(literal)));
};

export const andConditions =(...conditions: Condition[]): Condition => {
  const seen = new Set<string>();
  const result: Condition = [];
  for (const clause of conditions.flat()) {
    const key = clauseKey(clause);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clause);
  }
  return result;
};

export const orConditions = (conditions: Condition[]): Condition => {
  const [first, ...rest] = conditions;
  if (!first || conditions.some((condition) => !condition.length)) return NO_CONDITION;
  return rest.reduce<Condition>(
    (current, next) => andConditions(current.flatMap((left) => next.map((right) => uniqueLiterals([...left, ...right]))).filter((clause) => !isTautology(clause))),
    first,
  );
};

export const inheritedCondition = (condition: Condition): Condition =>
  condition.map((clause) => clause.map((literal) => (literal.endsWith(INHERITED_MARK) ? literal : `${literal}${INHERITED_MARK}`)));

export const formatCondition = (condition: Condition) => condition.map((clause) => clause.join(ALTERNATIVE_SEPARATOR)).join(CLAUSE_SEPARATOR);

export const objectCondition = (registry: NodeRegistry, data: Record<string, unknown>): Condition => {
  const { switchKind, bundle } = registry;
  if (!switchKind) return NO_CONDITION;
  const when = data[bundle.conditions.when];
  const unless = data[bundle.conditions.unless];
  const clauses: Condition = [];
  if (typeof when === 'string' && when) clauses.push([`${WHEN_SIGN}${formatAddress(switchKind, when)}`]);
  if (typeof unless === 'string' && unless) clauses.push([`${UNLESS_SIGN}${formatAddress(switchKind, unless)}`]);
  return clauses;
};

export type ConditionResolver = {
  ofNode: (node: IndexNode) => Condition;
  ofAddress: (address: string) => Condition;
  fullOfNode: (node: IndexNode) => Condition;
  fullOfAddress: (address: string) => Condition;
};

export const createConditionResolver = (registry: NodeRegistry, tree: Map<string, TreeRow>): ConditionResolver => {
  const byAddress = new Map<string, Condition>();
  const ancestorsCondition = (address: string): Condition =>
    andConditions(...[...(tree.get(address)?.ancestors ?? [])].reverse().map((ancestor) => inheritedCondition(ofAddress(ancestor))));
  const embeddingCondition = (node: IndexNode): Condition => {
    if (!node.owner) return NO_CONDITION;
    if (parseAddress(node.owner).kind === registry.switchKind) return [[`${WHEN_SIGN}${node.owner}`]];
    return ofAddress(node.owner);
  };
  const ofNode = (node: IndexNode): Condition => andConditions(objectCondition(registry, node.data), embeddingCondition(node));
  const ofAddress = (address: string): Condition => {
    const cached = byAddress.get(address);
    if (cached) return cached;
    byAddress.set(address, NO_CONDITION);
    const nodes = registry.nodesByAddress.get(address) ?? [];
    const base = nodes.find((node) => !node.owner);
    const condition = base ? ofNode(base) : orConditions(nodes.map(ofNode));
    byAddress.set(address, condition);
    return condition;
  };
  return {
    ofNode,
    ofAddress,
    fullOfNode: (node) => andConditions(ofNode(node), ancestorsCondition(node.address)),
    fullOfAddress: (address) => andConditions(ofAddress(address), ancestorsCondition(address)),
  };
};
