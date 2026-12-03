import { useEffect, useMemo, useRef } from 'react';
import type { ViewProps } from '@core/model';
import { useTheme } from '@shared/lib/theme';
import { z } from '@shared/lib/zod-setup';
import { buildFrameDocument, NAVIGATE_MESSAGE } from '../model/build-frame-document';
import { readFrameTokens } from '../model/read-frame-tokens';
import '../html-view.css';

const NavigateMessageSchema = z.object({ type: z.literal(NAVIGATE_MESSAGE), entity: z.string().regex(/^[^/]+\/.+$/) });

const ADDRESS_SEPARATOR = '/';

export const HtmlView = ({ view, context }: ViewProps) => {
  const { theme } = useTheme();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const html = typeof view.html === 'string' ? view.html : '';
  const tokens = useMemo(() => readFrameTokens(), [theme]);
  const { navigate } = context;

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      const parsed = NavigateMessageSchema.safeParse(event.data);
      if (!parsed.success) return;
      const [kind = '', ...rest] = parsed.data.entity.split(ADDRESS_SEPARATOR);
      navigate({ kind, id: rest.join(ADDRESS_SEPARATOR) });
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [navigate]);

  if (!html.trim()) {
    return (
      <section className="bp-shell-message">
        <p>
          This view has no page yet. Write HTML into <code>views/{view.id}.html</code>.
        </p>
      </section>
    );
  }
  return <iframe ref={frameRef} className="bp-html-view" title={view.name} sandbox="allow-scripts" srcDoc={buildFrameDocument(html, tokens)} />;
};
