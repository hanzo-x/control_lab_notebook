import { it, expect } from 'vitest';
import { toCsv } from '@/lib/csv/write';
it('chặn công thức trên chuỗi, không đổi số âm', () => expect(toCsv(['x'], [['=1'], ['+1'], ['-1'], ['@x'], ['\t1'], ['\r1'], ['  =1'], [-1], [null]])).toBe("x\r\n'=1\r\n'+1\r\n'-1\r\n'@x\r\n'\t1\r\n\"'\r1\"\r\n'  =1\r\n-1\r\n\r\n"));
it('escape dấu nháy và dấu phân cột', () => expect(toCsv(['a,b'], [['x"y']])).toBe('"a,b"\r\n"x""y"\r\n'));
it('Excel Việt', () => expect(toCsv(['a', 'b'], [[1.5, -2.5]], { delimiter: ';', decimal: ',', bom: true })).toBe('\uFEFFa;b\r\n1,5;-2,5\r\n'));
it('số không hữu hạn thành ô rỗng', () => expect(toCsv(['a', 'b'], [[NaN, Infinity]])).toBe('a,b\r\n,\r\n'));
