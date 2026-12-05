'use client';

import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ColumnMapping, ColumnRoleKey, QualityReport, TaskSchema } from '@/lib/types';

import { LAB_TEXT } from '@/components/lab/strings';

interface ColumnMappingFormProps {
  header: string[];
  schema: TaskSchema;
  suggested: ColumnMapping;
  timeUnitGuess: QualityReport['timeUnitGuess'];
  onConfirm: (mapping: ColumnMapping, timeScale: number) => void;
}

const roles = z.enum(['time', 'ref', 'y', 'u', 'e']);
const text = LAB_TEXT.mapping;
const unmapped = 'unset';

function MappingEditor({ header, schema, suggested, timeUnitGuess, onConfirm }: ColumnMappingFormProps) {
  const id = useId();
  const [mapping, setMapping] = useState<ColumnMapping>(() => Object.fromEntries(
    schema.columns.map(({ role }) => [role, header.includes(suggested[role] ?? '') ? suggested[role] : null]),
  ));
  const [errors, setErrors] = useState<Partial<Record<ColumnRoleKey, string[]>>>({});
  const [pending, setPending] = useState<ColumnMapping | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validator = z.partialRecord(roles, z.string().nullable()).superRefine((selected, context) => {
      const used = new Set<string>();
      for (const { role, required } of schema.columns) {
        const column = selected[role];
        let message: string | undefined;
        if (!column) {
          if (required) message = text.missing;
        } else if (!header.includes(column)) message = text.badChoice;
        else if (used.has(column)) message = text.duplicate;
        if (message) context.addIssue({ code: 'custom', path: [role], message });
        if (column) used.add(column);
      }
    });
    const parsed = validator.safeParse(mapping);
    if (!parsed.success) {
      setErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setErrors({});
    if (timeUnitGuess === 'ms') setPending(parsed.data);
    else onConfirm(parsed.data, 1);
  }

  function accept(scale: number) {
    if (!pending) return;
    onConfirm(pending, scale);
    setPending(null);
  }

  return (
    <>
      <form className="space-y-3" onSubmit={submit} aria-labelledby={id}>
        <h2 id={id} className="font-semibold">{text.title}</h2>
        {schema.columns.map(({ role, required, unit }) => {
          const column = mapping[role];
          const columnIndex = column == null ? -1 : header.indexOf(column);
          const fieldId = id + '-' + role;
          return (
            <div key={role} className="space-y-1">
              <label className="text-sm font-medium" htmlFor={fieldId}>
                {text.roles[role]}{unit && ' (' + unit + ')'}{required && ' · ' + text.required}
              </label>
              <Select value={columnIndex < 0 ? unmapped : 'col-' + columnIndex} onValueChange={(value) => {
                const chosen = value === unmapped ? null : header[Number(value.slice(4))] ?? null;
                setMapping((previous) => ({ ...previous, [role]: chosen }));
                setErrors((previous) => ({ ...previous, [role]: undefined }));
              }}>
                <SelectTrigger id={fieldId} aria-invalid={!!errors[role]?.length}
                  aria-describedby={errors[role]?.length ? fieldId + '-error' : undefined}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={unmapped}>{text.blank}</SelectItem>
                  {header.map((name, i) => <SelectItem key={i} value={'col-' + i}>{name}</SelectItem>)}
                </SelectContent>
              </Select>
              {!!errors[role]?.length && <p className="text-sm text-red-900 dark:text-red-200" id={fieldId + '-error'} role="alert">{errors[role]?.[0]}</p>}
            </div>
          );
        })}
        <Button type="submit">{text.submit}</Button>
      </form>
      <Dialog open={pending !== null} onOpenChange={(open) => { if (!open) setPending(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{text.unitQuestion}</DialogTitle>
            <DialogDescription>{text.unitHelp}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => accept(1)}>{text.seconds}</Button>
            <Button type="button" onClick={() => accept(0.001)}>{text.milliseconds}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ColumnMappingForm(props: ColumnMappingFormProps) {
  const key = JSON.stringify([props.header, props.schema.columns, props.suggested, props.timeUnitGuess]);
  return <MappingEditor key={key} {...props} />;
}
