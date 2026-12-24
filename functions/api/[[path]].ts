/**
 * Cloudflare Pages Function catch-all: /api/*
 * Ensures unknown API paths return JSON 404 with private, non-cached, noindex headers
 * instead of falling back to the SPA HTML document (HTTP 200).
 * Specific route files under functions/api/ always take routing precedence.
 */

import { adminError } from '../lib/adminSecurity';

export function handleApiNotFoundRequest(): Response {
  return adminError(404, 'NOT_FOUND', 'API endpoint not found.');
}

export const onRequest = () => handleApiNotFoundRequest();
