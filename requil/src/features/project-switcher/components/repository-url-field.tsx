type RepositoryUrlFieldProps = { value: string; onChange: (value: string) => void };

export const RepositoryUrlField = ({ value, onChange }: RepositoryUrlFieldProps) => (
  <label>
    Repository URL
    <input
      required
      autoFocus
      type="text"
      name="repository-url"
      spellCheck={false}
      autoComplete="off"
      placeholder="https://github.com/owner/map or owner/map"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
    <small>Cloned next to the registry. Id and name come from each project.yaml found in it.</small>
  </label>
);
