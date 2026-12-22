/**
 * Cloudflare Pages Function: POST /api/admin/submissions/:id/notes
 * Adds a plain-text private administrator note to a submission.
 */

import type { AdminEnv } from '../../../../lib/adminTypes';
import {
  adminError,
  adminJson,
  isValidSubmissionId,
  readAdminJson,
  verifyAdminMutationOrigin,
} from '../../../../lib/adminSecurity';
import { requireAdminSession } from '../../../../lib/adminSession';
import { MAX_NOTE_LENGTH, addSubmissionNote } from '../../../../lib/adminSubmissions';
import { sanitizeMultiline } from '../../../../lib/submission';

export interface AdminNoteCreateContext {
  request: Request;
  env: AdminEnv;
  params?: { id?: string | string[] };
}

function extractId(context: AdminNoteCreateContext): string | undefined {
  const paramId = Array.isArray(context.params?.id) ? context.params?.id[0] : context.params?.id;
  if (paramId) return paramId;
  const parts = new URL(context.request.url).pathname.split('/').filter(Boolean);
  return parts[parts.length - 2];
}

export async function handleAdminNoteCreateRequest(
  context: AdminNoteCreateContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', { Allow: 'POST' });
  }

  const originCheck = verifyAdminMutationOrigin(request, env);
  if (!originCheck.ok) {
    return adminError(403, originCheck.code, originCheck.message);
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const id = extractId(context);
  if (!isValidSubmissionId(id)) {
    return adminError(404, 'NOT_FOUND', 'Submission not found.');
  }

  const parsed = await readAdminJson(request, 8 * 1024);
  if (!parsed.ok) {
    return adminError(parsed.status, parsed.code, parsed.message);
  }

  if (!parsed.body || typeof parsed.body !== 'object' || Array.isArray(parsed.body)) {
    return adminError(422, 'VALIDATION_ERROR', 'Invalid note payload.');
  }

  const noteBody = parsed.body as Record<string, unknown>;
  const noteKeys = Object.keys(noteBody);
  if (noteKeys.length !== 1 || noteKeys[0] !== 'note') {
    return adminError(422, 'VALIDATION_ERROR', 'Invalid note payload.');
  }
  const rawNote = noteBody.note;
  if (typeof rawNote !== 'string') {
    return adminError(422, 'VALIDATION_ERROR', 'Note text is required.');
  }
  if (rawNote.length > MAX_NOTE_LENGTH) {
    return adminError(422, 'VALIDATION_ERROR', `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`);
  }

  const cleanNote = sanitizeMultiline(rawNote, MAX_NOTE_LENGTH);
  if (!cleanNote) {
    return adminError(422, 'VALIDATION_ERROR', 'Note cannot be empty.');
  }

  try {
    const created = await addSubmissionNote(auth.db, id, cleanNote);
    if (!created) {
      return adminError(404, 'NOT_FOUND', 'Submission not found.');
    }
    return adminJson({ ok: true, note: created }, 201);
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to save note right now.');
  }
}

export const onRequest = (context: AdminNoteCreateContext) =>
  handleAdminNoteCreateRequest(context);
