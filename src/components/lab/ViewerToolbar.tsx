'use client';

import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ChartPreset } from '@/components/scope/types';

import { LAB_TEXT } from '@/components/lab/strings';

interface ViewerToolbarProps {
  preset: ChartPreset;
  onPresetChange: (preset: ChartPreset) => void;
  onReset: () => void;
  cursorsOn: boolean;
  onToggleCursors: () => void;
  onExport: (format: 'png' | 'svg') => void;
}

const styles: ChartPreset[] = ['scope', 'dark', 'report'];

export function ViewerToolbar({ preset, onPresetChange, onReset, cursorsOn, onToggleCursors, onExport }: ViewerToolbarProps) {
  const text = LAB_TEXT.toolbar;
  const id = useId();
  return (
    <div role="group" aria-label={text.title} className="flex flex-wrap items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium">{text.preset}</label>
      <Select value={preset} onValueChange={(value) => {
        if (value === 'scope' || value === 'dark' || value === 'report') onPresetChange(value);
      }}>
        <SelectTrigger id={id}><SelectValue /></SelectTrigger>
        <SelectContent>{styles.map((style) => <SelectItem key={style} value={style}>{text[style]}</SelectItem>)}</SelectContent>
      </Select>
      <Button type="button" variant="outline" onClick={onReset}>{text.reset}</Button>
      <Button type="button" variant={cursorsOn ? 'default' : 'outline'} aria-pressed={cursorsOn} onClick={onToggleCursors}>{text.cursors}</Button>
      <Button type="button" variant="outline" onClick={() => onExport('png')}>{text.png}</Button>
      <Button type="button" variant="outline" onClick={() => onExport('svg')}>{text.svg}</Button>
    </div>
  );
}
