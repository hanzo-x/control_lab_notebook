import { z } from 'zod';

import { MAX_CSV_BYTES, MAX_TAG_LENGTH, MAX_TAGS } from '@/lib/limits';
import { mappingSchema, uploadRunSchema } from '@/lib/schemas/actions';

export const entityId = z.string({ error: 'Mã không hợp lệ.' }).trim().min(1, { error: 'Mã không hợp lệ.' }).max(120, { error: 'Mã không hợp lệ.' });

const csvText = z.string({ error: 'Chưa có nội dung tệp CSV.' })
  .min(1, { error: 'Tệp CSV đang trống.' })
  .max(MAX_CSV_BYTES, { error: 'Tệp vượt quá dung lượng cho phép.' });

const tag = z.string().trim().toLowerCase()
  .min(1, { error: 'Thẻ không được để trống.' })
  .max(MAX_TAG_LENGTH, { error: `Mỗi thẻ tối đa ${MAX_TAG_LENGTH} ký tự.` })
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} _.-]*$/u, { error: 'Thẻ chỉ gồm chữ, số, khoảng trắng, dấu gạch ngang, gạch dưới hoặc dấu chấm.' });

const tagList = z.array(tag, { error: 'Thẻ phải là danh sách văn bản.' })
  .max(MAX_TAGS, { error: `Tối đa ${MAX_TAGS} thẻ.` })
  .transform((list) => [...new Set(list)])
  .default([]);

export const previewRunSchema = z.strictObject({
  taskId: entityId,
  groupId: entityId,
  text: csvText,
  mapping: mappingSchema.optional(),
  timeScale: uploadRunSchema.shape.timeScale,
}, { error: 'Hãy gửi đúng các trường được yêu cầu.' });

export const submitRunSchema = previewRunSchema.extend({
  label: uploadRunSchema.shape.label,
  tags: tagList,
  fileName: z.string().trim().max(200).optional(),
});

export const runIdSchema = z.strictObject({ runId: entityId }, { error: 'Hãy gửi đúng các trường được yêu cầu.' });
export const updateRunSchema = runIdSchema.extend({
  label: uploadRunSchema.shape.label,
  tags: tagList,
});
export const taskIdSchema = z.strictObject({ taskId: entityId }, { error: 'Hãy gửi đúng các trường được yêu cầu.' });
