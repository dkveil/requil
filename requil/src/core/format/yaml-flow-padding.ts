const PADDED_FLOW_PATTERN = /[[{] [^\s\]}]/g;
const TIGHT_FLOW_PATTERN = /[[{][\w-]+[:,\]]/g;

export const prefersFlowPadding = (text: string) => (text.match(PADDED_FLOW_PATTERN) ?? []).length > (text.match(TIGHT_FLOW_PATTERN) ?? []).length;

export const prefersTightFlow = (text: string) => (text.match(TIGHT_FLOW_PATTERN) ?? []).length > (text.match(PADDED_FLOW_PATTERN) ?? []).length;
