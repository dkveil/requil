type PackPlanLinesProps = { title: string; lines: string[] };

export const PackPlanLines = ({ title, lines }: PackPlanLinesProps) =>
  lines.length ? (
    <div className="bp-pack-plan-group">
      <b>{title}</b>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  ) : null;
