export function safeFileName(text: string, fallback = 'xuat'): string {
  const slug = text
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[-._]+|[-._]+$/g, '').slice(0, 60);
  return slug || fallback;
}

export function csvResponse(body: string, fileName: string): Response {
  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeFileName(fileName)}.csv"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function csvOptions(request: Request): { delimiter: ',' | ';'; decimal: '.' | ','; bom: boolean } {
  const excel = new URL(request.url).searchParams.get('format') === 'excel';
  return excel ? { delimiter: ';', decimal: ',', bom: true } : { delimiter: ',', decimal: '.', bom: false };
}
