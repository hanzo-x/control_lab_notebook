'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { DragEvent } from 'react';

import { Button } from '@/components/ui/button';

import { LAB_TEXT } from '@/components/lab/strings';

interface UploadDropzoneProps {
  maxBytes: number;
  onFileText: (text: string, fileName: string) => void;
  disabled?: boolean;
}

function readUtf8(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onabort = () => reject(new Error('Đọc tệp bị hủy.'));
    reader.onload = () => {
      if (!(reader.result instanceof ArrayBuffer)) {
        reject(new Error('Tệp không đọc được.'));
        return;
      }
      resolve(new TextDecoder('utf-8', { ignoreBOM: true }).decode(reader.result));
    };
    reader.readAsArrayBuffer(file);
  });
}

export function UploadDropzone({ maxBytes, onFileText, disabled = false }: UploadDropzoneProps) {
  const text = LAB_TEXT.upload;
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => () => { generation.current++; }, [disabled]);

  async function pick(list: FileList | File[]) {
    if (disabled || list.length === 0) return;
    const request = ++generation.current;
    setError('');
    setBusy(null);
    if (list.length !== 1) {
      setError(text.one);
      return;
    }
    const file = list[0];
    if (!/\.csv$/i.test(file.name)) {
      setError(text.extension);
      return;
    }
    if (!Number.isFinite(maxBytes) || file.size > maxBytes) {
      setError(text.size);
      return;
    }
    setBusy(request);
    let contents: string;
    try {
      contents = await readUtf8(file);
    } catch {
      if (request === generation.current) setError(text.readError);
      return;
    } finally {
      setBusy((pending) => pending === request ? null : pending);
    }
    if (request === generation.current) onFileText(contents, file.name);
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    void pick(event.dataTransfer.files);
  }

  return (
    <section aria-labelledby={id} aria-busy={busy !== null && !disabled}
      className="space-y-2 rounded-md border border-dashed border-slate-500 p-4"
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
      }}
      onDrop={onDrop}>
      <h2 id={id} className="font-semibold">{text.title}</h2>
      <p className="text-sm">{text.drop} {text.limit} {maxBytes.toLocaleString('vi-VN')} byte.</p>
      <input ref={input} type="file" accept=".csv,text/csv" aria-label={text.input}
        tabIndex={-1} className="sr-only" disabled={disabled}
        onChange={(event) => {
          if (event.currentTarget.files) void pick(event.currentTarget.files);
          event.currentTarget.value = '';
        }} />
      <Button type="button" variant="outline" disabled={disabled} onClick={() => input.current?.click()}>{text.pick}</Button>
      {busy !== null && !disabled && <p role="status">{text.reading}</p>}
      {error && <p role="alert" className="font-medium text-red-900 dark:text-red-200">{error}</p>}
    </section>
  );
}
