import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type DropdownOption = { value: string; label: string; disabled?: boolean };

type DropdownProps = {
  id?: string;
  options: DropdownOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  emptyMessage?: string;
};

const Dropdown: React.FC<DropdownProps> = ({
  id,
  options,
  value,
  onChange,
  placeholder = 'Select',
  disabled,
  className,
  triggerClassName,
  contentClassName,
  emptyMessage = 'No options',
}) => {
  const hasOptions = Array.isArray(options) && options.length > 0;
  const normalizedValue = value && value.length > 0 ? value : undefined;
  return (
    <Select value={normalizedValue} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className={triggerClassName}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        {hasOptions ? (
          options.map(opt => (
            <SelectItem key={`${opt.value}-${opt.label}`} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </SelectItem>
          ))
        ) : (
          <SelectItem value="__empty__" disabled>
            {emptyMessage}
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
};

export default Dropdown;