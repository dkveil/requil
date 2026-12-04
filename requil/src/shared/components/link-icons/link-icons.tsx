import type { MouseEvent, PointerEvent } from 'react';
import type { LinkField } from '@core/data';
import { cn } from '@shared/lib/cn';
import { Icon } from '../icon';
import './link-icons.css';

type LinkIconsProps = { links: LinkField[]; className?: string; size?: number };

const LINK_ICON_SIZE_PX = 13;

const stop = (event: PointerEvent | MouseEvent) => event.stopPropagation();

export const linkTitle = (link: LinkField) => `${link.label} (${link.host})`;

export const LinkIcons = ({ links, className, size = LINK_ICON_SIZE_PX }: LinkIconsProps) =>
  links.length ? (
    <span className={cn('bp-link-icons', className ?? false)}>
      {links.map((link) => (
        <a
          key={link.field}
          className="bp-link-icon"
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          title={linkTitle(link)}
          aria-label={linkTitle(link)}
          data-link-field={link.field}
          data-design={link.isDesign ? '' : undefined}
          draggable={false}
          onPointerDown={stop}
          onMouseDown={stop}
          onClick={stop}
          onDoubleClick={stop}
        >
          <Icon name={link.isDesign ? 'figma' : 'external'} size={size} />
        </a>
      ))}
    </span>
  ) : null;
