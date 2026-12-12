/**
 * Pure standards-compliant QR payload formatters for URL, Wi-Fi, vCard 3.0, Email, and Text.
 */

export type QrMode = 'url' | 'wifi' | 'vcard' | 'email' | 'text' | 'sms' | 'phone' | 'event';
export type QrErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiQrPayload(params: {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}): string {
  const ssid = escapeWifiField(params.ssid.trim());
  const password = params.encryption === 'nopass' ? '' : escapeWifiField(params.password);
  return `WIFI:T:${params.encryption};S:${ssid};P:${password};H:${params.hidden ? 'true' : 'false'};;`;
}

export function buildVCardQrPayload(params: {
  fullName: string;
  organization: string;
  phone: string;
  email: string;
  website: string;
}): string {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
  const cleanName = params.fullName.trim();
  if (cleanName) {
    lines.push(`FN:${cleanName}`);
    lines.push(`N:${cleanName};;;;`);
  }
  if (params.organization.trim()) lines.push(`ORG:${params.organization.trim()}`);
  if (params.phone.trim()) lines.push(`TEL;TYPE=CELL:${params.phone.trim()}`);
  if (params.email.trim()) lines.push(`EMAIL:${params.email.trim()}`);
  if (params.website.trim()) lines.push(`URL:${params.website.trim()}`);
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function buildEmailQrPayload(params: {
  to: string;
  subject: string;
  body: string;
}): string {
  const to = params.to.trim();
  const query = new URLSearchParams();
  if (params.subject.trim()) query.set('subject', params.subject.trim());
  if (params.body.trim()) query.set('body', params.body.trim());
  const qs = query.toString();
  return qs ? `mailto:${to}?${qs}` : `mailto:${to}`;
}

export function buildSmsQrPayload(params: { phone: string; message: string }): string {
  const cleanPhone = params.phone.trim();
  const msg = params.message.trim();
  if (!cleanPhone) return '';
  return msg ? `SMSTO:${cleanPhone}:${msg}` : `SMSTO:${cleanPhone}`;
}

export function buildPhoneQrPayload(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+*#()-]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

function formatIcalTimestamp(localDateTime: string): string {
  // Accepts YYYY-MM-DDTHH:MM (datetime-local) or YYYY-MM-DD
  const trimmed = localDateTime.trim();
  if (!trimmed) return '';
  const dtMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (dtMatch) {
    return `${dtMatch[1]}${dtMatch[2]}${dtMatch[3]}T${dtMatch[4]}${dtMatch[5]}00`;
  }
  const dMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dMatch) {
    return `${dMatch[1]}${dMatch[2]}${dMatch[3]}T090000`;
  }
  return '';
}

export function buildCalendarEventQrPayload(params: {
  title: string;
  location: string;
  startLocal: string;
  endLocal: string;
  notes: string;
}): string {
  const title = params.title.trim();
  if (!title) return '';
  const dtStart = formatIcalTimestamp(params.startLocal);
  const dtEnd = formatIcalTimestamp(params.endLocal) || dtStart;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `SUMMARY:${title}`];
  if (dtStart) lines.push(`DTSTART:${dtStart}`);
  if (dtEnd) lines.push(`DTEND:${dtEnd}`);
  if (params.location.trim()) lines.push(`LOCATION:${params.location.trim()}`);
  if (params.notes.trim()) lines.push(`DESCRIPTION:${params.notes.trim().replace(/\r?\n/g, '\\n')}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\n');
}
