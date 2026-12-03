import { Document, isMap, isScalar, isSeq, visit, type Node, type ToStringOptions } from 'yaml';

const FLOW_ITEM_MAX_CHARS = 120;
const FLOW_PAIR_OVERHEAD_CHARS = 4;

export const YAML_WRITE_OPTIONS: ToStringOptions = { lineWidth: 0, nullStr: '' };

const estimateFlowLength = (node: unknown) => {
  if (!isMap(node)) return Number.POSITIVE_INFINITY;
  let length = FLOW_PAIR_OVERHEAD_CHARS;
  for (const pair of node.items) {
    if (!isScalar(pair.key) || !isScalar(pair.value)) return Number.POSITIVE_INFINITY;
    length += String(pair.key.value).length + String(pair.value.value).length + FLOW_PAIR_OVERHEAD_CHARS;
  }
  return length;
};

export const applyFlowStyle = <T extends Document | Node>(target: T): T => {
  visit(target, {
    Seq: (_key, node) => {
      if (!isSeq(node) || !node.items.length || node.flow) return;
      const fits = node.items.every((item) => isMap(item) && !item.flow && estimateFlowLength(item) <= FLOW_ITEM_MAX_CHARS);
      if (!fits) return;
      for (const item of node.items) if (isMap(item)) item.flow = true;
    },
  });
  return target;
};

export const createYamlDocument = (data: unknown) => applyFlowStyle(new Document(data, { aliasDuplicateObjects: false }));

export const createYamlNode = (document: Document, value: unknown) =>
  applyFlowStyle(document.createNode(value, { aliasDuplicateObjects: false }));

export const stringifyYaml = (data: unknown) => createYamlDocument(data).toString(YAML_WRITE_OPTIONS);
