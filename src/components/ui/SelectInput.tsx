import type { SelectHTMLAttributes } from 'react';

type Option = {
  value: string;
  label: string;
};

type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: Option[];
  placeholder?: string;
};

export function SelectInput({ label, id, options, placeholder, ...props }: SelectInputProps) {
  const selectId = id ?? props.name ?? label;

  return (
    <label className="field" htmlFor={selectId}>
      <span>{label}</span>
      <select id={selectId} className="input" {...props}>
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
