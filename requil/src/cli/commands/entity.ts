import path from 'node:path';
import { parseAssignmentValue } from '@core/data';
import { parseAddress } from '@core/index';
import type { EntityData, KindDef } from '@core/model';
import {
  deleteEntity,
  entityReferrers,
  hasEntity,
  hasKind,
  planEntityCreate,
  planEntityPatch,
  readKind,
  referencedError,
  writeAgentDocs,
  writePlannedEntity,
} from '@server/project-fs';
import { flagString, flagValues, type ParsedArgs } from '../parse-args';
import { runNewStep } from './entity-new-step';
import { printFindings } from '../print-findings';

const USAGE =
  'Usage: entity new <project dir> <kind> [--id <id>] [--under <kind/id>] [--after <kind/id>] [--set key=value ...] | entity set <project dir> <kind/id> [--set key=value ...] [--unset key ...] | entity rm <project dir> <kind/id> [--force]';
const ASSIGNMENT_SEPARATOR = '=';

const parseAssignments = (kind: KindDef, assignments: string[]): EntityData => {
  const data: EntityData = {};
  for (const assignment of assignments) {
    const separator = assignment.indexOf(ASSIGNMENT_SEPARATOR);
    if (separator <= 0) throw new Error(`--set expects key=value, got “${assignment}”.`);
    const key = assignment.slice(0, separator).trim();
    data[key] = parseAssignmentValue(kind, key, assignment.slice(separator + 1));
  }
  return data;
};

const runNew = (parsed: ParsedArgs) => {
  const [, dir, kind] = parsed.positional;
  if (!dir || !kind) throw new Error(USAGE);
  if (!hasKind(dir, kind)) {
    console.error(`ERROR unknown kind "${kind}"`);
    return 1;
  }
  const data = parseAssignments(readKind(dir, kind), flagValues(parsed, 'set'));
  const under = flagString(parsed, 'under');
  const after = flagString(parsed, 'after');
  if (under || after) return runNewStep({ dir, kind, id: flagString(parsed, 'id') ?? undefined, data, under, after });
  const planned = planEntityCreate(dir, { kind, id: flagString(parsed, 'id') ?? undefined, data });
  if (planned.error != null) {
    if (planned.findings.length) printFindings(planned.findings);
    else console.error(`ERROR ${planned.error}`);
    return 1;
  }
  writePlannedEntity(dir, planned);
  writeAgentDocs(dir);
  console.log(`Created ${kind}/${planned.id}: ${Object.keys(planned.files).join(', ')}`);
  return 0;
};

const runSet = (parsed: ParsedArgs) => {
  const [, dir, address] = parsed.positional;
  const { kind, id } = parseAddress(address ?? '');
  const unset = flagValues(parsed, 'unset');
  const assignments = flagValues(parsed, 'set');
  if (!dir || !kind || !id || (!assignments.length && !unset.length)) throw new Error(USAGE);
  if (!hasKind(dir, kind) || !hasEntity(dir, kind, id)) {
    console.error(`ERROR there is no entity ${kind}/${id}`);
    return 1;
  }
  const planned = planEntityPatch(dir, kind, id, { set: parseAssignments(readKind(dir, kind), assignments), unset });
  if (planned.error != null) {
    if (planned.findings.length) printFindings(planned.findings);
    else console.error(`ERROR ${planned.error}`);
    return 1;
  }
  writePlannedEntity(dir, planned);
  writeAgentDocs(dir);
  console.log(`Changed ${kind}/${id}: ${[...Object.keys(parseAssignments(readKind(dir, kind), assignments)).map((key) => `set ${key}`), ...unset.map((key) => `unset ${key}`)].join(', ')}`);
  return 0;
};

const runRemove = (parsed: ParsedArgs) => {
  const [, dir, address] = parsed.positional;
  const { kind, id } = parseAddress(address ?? '');
  if (!dir || !kind || !id) throw new Error(USAGE);
  if (!hasKind(dir, kind) || !hasEntity(dir, kind, id)) {
    console.error(`ERROR there is no entity ${kind}/${id}`);
    return 1;
  }
  const referrers = entityReferrers(dir, kind, id);
  if (referrers.length && !parsed.flags.force) {
    console.error(`ERROR ${referencedError(kind, id, referrers)}`);
    return 1;
  }
  const cleaned = deleteEntity(dir, kind, id);
  writeAgentDocs(dir);
  console.log(`Deleted ${kind}/${id} from ${path.resolve(dir)}${cleaned.length ? `; removed from the children list of ${cleaned.join(', ')}` : ''}${referrers.length ? `; still referenced by ${referrers.join(', ')}` : ''}`);
  return 0;
};

export const runEntity = (parsed: ParsedArgs) => {
  const [action] = parsed.positional;
  if (action === 'new') return runNew(parsed);
  if (action === 'set') return runSet(parsed);
  if (action === 'rm') return runRemove(parsed);
  throw new Error(USAGE);
};
