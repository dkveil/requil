import { MarkdownText } from '@features/details';

import type { PageText } from '../model/page-model';

type PageTextsProps = { texts: PageText[]; brokenTitle: string; onOpen: (kind: string, id: string) => void };

export const PageTexts = ({ texts, brokenTitle, onOpen }: PageTextsProps) => (
  <div className="bp-page-texts">
    {texts.map((text) => (
      <section key={text.key} className="bp-page-section" data-field={text.key}>
        {text.heading && <h2>{text.heading}</h2>}
        {text.type === 'markdown' ? (
          <div className="bp-md bp-page-prose">
            <MarkdownText text={text.text} brokenTitle={brokenTitle} onOpen={onOpen} />
          </div>
        ) : (
          <ul className="bp-md bp-page-prose">
            {text.items.map((item, position) => (
              <li key={position}>
                <MarkdownText text={item} brokenTitle={brokenTitle} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        )}
      </section>
    ))}
  </div>
);
