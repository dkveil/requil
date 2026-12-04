import type { ComponentProps } from 'react';

export type IconName = 'eye' | 'eye-off';

type IconProps = Omit<ComponentProps<'svg'>, 'children'> & { name: IconName; size?: number };

const ICON_SIZE_PX = 14;
const ICON_STROKE_WIDTH = 1.5;
const EYE_PATH = 'M1.5 8s2.4-4.5 6.5-4.5 6.5 4.5 6.5 4.5-2.4 4.5-6.5 4.5S1.5 8 1.5 8Z';
const PUPIL_RADIUS = 2;
const SLASH_PATH = 'M2.5 13.5 13.5 2.5';

export const Icon = ({ name, size = ICON_SIZE_PX, ...props }: IconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={ICON_STROKE_WIDTH}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path d={EYE_PATH} />
    <circle cx={8} cy={8} r={PUPIL_RADIUS} />
    {name === 'eye-off' && <path d={SLASH_PATH} />}
  </svg>
);
