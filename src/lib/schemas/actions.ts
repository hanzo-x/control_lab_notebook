import { z } from 'zod';

const objectError = { error: 'Hãy gửi đúng các trường được yêu cầu.' };
const text = (min: number, max: number) => z.string({ error: 'Vui lòng nhập văn bản.' }).trim()
  .min(min, { error: `Cần ít nhất ${min} ký tự.` }).max(max, { error: `Tối đa ${max} ký tự.` });
const id = text(1, 120);
const finite = z.number({ error: 'Vui lòng nhập số hữu hạn.' }).finite({ error: 'Vui lòng nhập số hữu hạn.' });
const role = z.enum(['time', 'ref', 'y', 'u', 'e'], { error: 'Vai trò cột không hợp lệ.' });
const mode = z.enum(['STEP', 'TRACKING'], { error: 'Hãy chọn STEP hoặc TRACKING.' });
const column = z.strictObject({
  role, required: z.boolean({ error: 'Hãy chọn cột bắt buộc hay tùy chọn.' }),
  unit: text(1, 64).optional(),
  aliases: z.array(text(1, 64), { error: 'Tên thay thế phải là danh sách văn bản.' }).optional(),
  min: finite.optional(), max: finite.optional(),
}, objectError).refine(c => c.min === undefined || c.max === undefined || c.min <= c.max, {
  error: 'Giá trị nhỏ nhất phải không lớn hơn giá trị lớn nhất.', path: ['max'],
});
export const taskSchema = z.strictObject({
  mode, columns: z.array(column, { error: 'Hãy nhập danh sách cột.' })
    .min(1, { error: 'Cần ít nhất một cột.' }).max(5, { error: 'Tối đa 5 vai trò cột.' }),
  maxTimeGapFactor: finite.positive({ error: 'Hệ số khoảng thời gian phải lớn hơn 0.' }).optional(),
}, objectError).superRefine((s, ctx) => {
  if (new Set(s.columns.map(c => c.role)).size !== s.columns.length) {
    ctx.addIssue({ code: 'custom', path: ['columns'], message: 'Mỗi vai trò chỉ xuất hiện một lần.' });
  }
  if (!s.columns.some(c => c.role === 'time' && c.required)) {
    ctx.addIssue({ code: 'custom', path: ['columns'], message: 'Cần cột thời gian bắt buộc.' });
  }
});
export const createTaskSchema = z.strictObject({
  title: text(3, 120), description: text(0, 2000).optional(), mode, schema: taskSchema,
}, objectError).refine(x => x.mode === x.schema.mode, {
  error: 'Chế độ của bài và cấu hình phải giống nhau.', path: ['mode'],
});
export const createGroupSchema = z.strictObject({ name: text(1, 80) }, objectError);
export const joinGroupSchema = z.strictObject({ code: text(1, 120) }, objectError);
const columnName = text(1, 64).nullable().optional();
export const mappingSchema = z.strictObject({
  time: columnName, ref: columnName, y: columnName, u: columnName, e: columnName,
}, objectError);
export const uploadRunSchema = z.strictObject({
  label: text(1, 80), taskId: id, mapping: mappingSchema.optional(),
  timeScale: z.union([z.literal(1), z.literal(0.001)], { error: 'Chỉ chọn giây hoặc mili giây.' }).optional(),
}, objectError);
export const reviewRunSchema = z.strictObject({
  status: z.enum(['APPROVED', 'FLAGGED'], { error: 'Chỉ được duyệt hoặc đánh dấu.' }),
  note: text(0, 500).optional(),
}, objectError);
export const commentSchema = z.strictObject({
  body: text(1, 1000), tAnchor: finite.nonnegative({ error: 'Mốc thời gian không được âm.' }).optional(),
}, objectError);
export function flattenActionError<T>(error: z.ZodError<T>) {
  return z.flattenError(error);
}

export const updateTaskSchema = z.strictObject({
  taskId: id, title: text(3, 120), description: text(0, 2000).optional(),
}, objectError);
export const groupIdSchema = z.strictObject({ groupId: id }, objectError);
export const renameGroupSchema = z.strictObject({ groupId: id, name: text(1, 80) }, objectError);
export const commentIdSchema = z.strictObject({ commentId: id }, objectError);
