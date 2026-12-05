import { useId } from 'react';

import type { IssueLevel, QualityReport } from '@/lib/types';

import { LAB_TEXT } from '@/components/lab/strings';

const LEVELS: IssueLevel[] = ['error', 'warning', 'info'];
const ICONS = { error: '×', warning: '⚠', info: 'ⓘ' };

export function QualityReportView({ report }: { report: QualityReport }) {
  const id = useId();
  const text = LAB_TEXT.quality;
  const summary = [
    [text.read, report.rowsRead],
    [text.kept, report.rowsKept],
    [text.dropped, report.rowsDropped],
  ] as const;
  return (
    <section className="space-y-3" aria-labelledby={id}>
      <div>
        <h2 id={id} className="font-semibold">{text.title}</h2>
        <p className="text-sm">{report.ok ? text.ok : text.failed}</p>
      </div>
      <dl className="flex flex-wrap gap-4">
        {summary.map(([label, value]) => <div key={label}><dt className="text-sm">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
      </dl>
      {!report.issues.length && <p>{text.clear}</p>}
      {LEVELS.map((level) => {
        const issues = report.issues.filter((issue) => issue.level === level);
        if (!issues.length) return null;
        return (
          <div key={level}>
            <h3 className="font-medium"><span aria-hidden="true">{ICONS[level]} </span>{text[level]}</h3>
            <ul className="space-y-2 pl-5">
              {issues.map((issue, index) => (
                <li className="list-disc text-sm" key={issue.code + ':' + index}>
                  {issue.message}
                  {issue.column && <span> · {text.column} {issue.column}</span>}
                  {!!issue.rows?.length && <span className="block">
                    {text.rows} {issue.rows.slice(0, 20).join(', ')}
                    {issue.rows.length > 20 && ' · +' + (issue.rows.length - 20) + ' ' + text.more}
                  </span>}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
