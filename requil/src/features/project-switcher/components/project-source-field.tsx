type SourceOption = { id: string; name: string };

type ProjectSourceFieldProps = {
  mode: 'template' | 'copy';
  value: string;
  sources: SourceOption[];
  onChange: (value: string) => void;
};

export const ProjectSourceField = ({ mode, value, sources, onChange }: ProjectSourceFieldProps) => (
  <label>
    {mode === 'template' ? 'Template' : 'Source project'}
    <select required value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="" disabled>
        {sources.length ? 'Choose…' : 'None available'}
      </option>
      {sources.map((source) => (
        <option key={source.id} value={source.id}>
          {source.name}
        </option>
      ))}
    </select>
  </label>
);
