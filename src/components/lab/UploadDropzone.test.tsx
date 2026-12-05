// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { UploadDropzone } from '@/components/lab/UploadDropzone';

afterEach(cleanup);

it('rejects oversized CSVs and delivers valid UTF-8 CSV text with its BOM', async () => {
  const onFileText = vi.fn();
  render(<UploadDropzone maxBytes={32} onFileText={onFileText} />);
  const input = screen.getByLabelText('Tệp CSV trên thiết bị');
  fireEvent.change(input, { target: { files: [new File(['A'.repeat(33)], 'big.csv')] } });
  expect(screen.getByRole('alert').textContent).toContain('vượt quá dung lượng');
  expect(onFileText).not.toHaveBeenCalled();
  const csv = '\uFEFFt;q\n0;1';
  fireEvent.change(input, { target: { files: [new File([csv], 'run.CSV')] } });
  await waitFor(() => expect(onFileText).toHaveBeenCalledWith(csv, 'run.CSV'));
});
