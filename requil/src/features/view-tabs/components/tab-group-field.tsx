import { VIEW_TAB_GROUP_MAX_LENGTH } from '@core/schema';

type TabGroupFieldProps = { value: string; groups: string[]; onChange: (value: string) => void };

const OPTIONS_ID = 'bp-tab-group-options';

export const TabGroupField = ({ value, groups, onChange }: TabGroupFieldProps) => (
  <label>
    Group
    <input
      name="tab-group"
      list={groups.length ? OPTIONS_ID : undefined}
      maxLength={VIEW_TAB_GROUP_MAX_LENGTH}
      autoComplete="off"
      placeholder={groups.length ? 'None, an existing group or a new name' : 'None or a new group name'}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
    {groups.length > 0 && (
      <datalist id={OPTIONS_ID}>
        {groups.map((group) => (
          <option key={group} value={group} />
        ))}
      </datalist>
    )}
    <small>Optional. Views of one group share one tab that lists them.</small>
  </label>
);
