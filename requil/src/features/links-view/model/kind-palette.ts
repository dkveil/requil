export const KIND_PALETTE = ['#5b84d6', '#3c9e8f', '#c98d3a', '#cf6b86', '#6f9a45', '#4b9cbf', '#c4734a', '#7a7fcf', '#a58f3a', '#8c8a80'] as const;

export const FEATURE_COLOR = 'var(--bp-lg-feature)';

export const kindColor = (position: number): string => KIND_PALETTE[position % KIND_PALETTE.length] ?? KIND_PALETTE[0];
