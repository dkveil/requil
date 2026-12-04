import type { ComponentProps } from 'react';
import { ICON_PATHS, type IconName } from './icon-paths';

type IconProps = Omit<ComponentProps<'svg'>, 'children'> & { name: IconName; size?: number };

const ICON_SIZE_PX = 14;
const ICON_STROKE_WIDTH = 1.5;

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
    {ICON_PATHS[name].map((path) => (
      <path key={path} d={path} />
    ))}
  </svg>
);
