import { isRecord } from '@core/data';

type EvidenceListProps = { label: string; value: unknown };

const EVIDENCE_KEYS = ['file', 'commit', 'endpoint'] as const;

export const EvidenceList = ({ label, value }: EvidenceListProps) => {
  if (!Array.isArray(value) || !value.length) return null;
  return (
    <section className="bp-list-field">
      <h3>{label}</h3>
      <ul className="bp-list-values">
        {value.filter(isRecord).map((item, index) => {
          const key = EVIDENCE_KEYS.find((name) => typeof item[name] === 'string');
          return (
            <li key={index}>
              {key && <i className="bp-list-evidence-kind">{key}</i>}
              <code>{key ? String(item[key]) : ''}</code>
              {typeof item.note === 'string' && <small>{item.note}</small>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
