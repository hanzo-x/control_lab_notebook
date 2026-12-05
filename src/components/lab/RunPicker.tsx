'use client';

import { useId } from 'react';

import { Checkbox } from '@/components/ui/checkbox';

import { LAB_TEXT } from '@/components/lab/strings';

interface RunPickerProps {
  runs: ReadonlyArray<{ id: string; label: string }>;
  selectedIds: readonly string[];
  max?: number;
  onChange: (selectedIds: string[]) => void;
}

export function RunPicker({ runs, selectedIds, max = 6, onChange }: RunPickerProps) {
  const id = useId();
  const text = LAB_TEXT.runs;
  const limit = Math.min(runs.length, Number.isFinite(max) ? Math.max(1, Math.min(6, Math.floor(max))) : 6);
  const minimum = Math.min(2, limit);
  const selected = [...new Set(selectedIds)].filter((value) => runs.some((run) => run.id === value)).slice(0, limit);

  return (
    <fieldset aria-describedby={id} className="space-y-2 rounded-md border border-slate-400 p-3">
      <legend className="px-1 font-semibold">{text.title}</legend>
      <p id={id} className="text-sm">
        {selected.length}/{limit} Run
        {minimum >= 2 && selected.length < minimum && ' · ' + text.minimum}
      </p>
      <div className="flex flex-wrap gap-3">
        {runs.map((run, index) => {
          const checked = selected.includes(run.id);
          const disabled = checked ? selected.length <= minimum : selected.length >= limit;
          const fieldId = id + '-run-' + index;
          return (
            <label key={run.id} htmlFor={fieldId} className="flex items-center gap-2 text-sm">
              <Checkbox id={fieldId} checked={checked} disabled={disabled}
                onCheckedChange={(value) => onChange(value ? [...selected, run.id] : selected.filter((item) => item !== run.id))} />
              {run.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
