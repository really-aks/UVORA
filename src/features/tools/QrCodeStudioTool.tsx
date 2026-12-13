import { AlertTriangle, Check, Copy, Download, QrCode } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import { triggerBlobDownload, triggerTextDownload } from '../../lib/files/downloadHelper';
import {
  calculateWcagContrast,
  getRelativeLuminance,
  parseColorInput,
} from '../../lib/tools/colorTools';
import {
  type QrErrorCorrectionLevel,
  type QrMode,
  buildCalendarEventQrPayload,
  buildEmailQrPayload,
  buildPhoneQrPayload,
  buildSmsQrPayload,
  buildVCardQrPayload,
  buildWifiQrPayload,
} from '../../lib/tools/qrEngine';

const QR_MODES: Array<{ id: QrMode; label: string }> = [
  { id: 'url', label: 'URL / Link' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'vcard', label: 'Contact vCard' },
  { id: 'email', label: 'Email' },
  { id: 'sms', label: 'SMS' },
  { id: 'phone', label: 'Phone' },
  { id: 'event', label: 'Calendar Event' },
  { id: 'text', label: 'Plain Text' },
];

export default function QrCodeStudioTool() {
  const [mode, setMode] = useState<QrMode>('url');
  const [urlValue, setUrlValue] = useState('https://uvora.pages.dev');
  const [textValue, setTextValue] = useState('UVORA — One place. Endless possibilities.');

  // Wi-Fi fields
  const [wifiSsid, setWifiSsid] = useState('StudioGuest');
  const [wifiPass, setWifiPass] = useState('aurora-2026');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  // vCard fields
  const [vcName, setVcName] = useState('Alex Rivera');
  const [vcOrg, setVcOrg] = useState('UVORA Studio');
  const [vcPhone, setVcPhone] = useState('+1 555 014 2026');
  const [vcEmail, setVcEmail] = useState('alex@example.com');
  const [vcWeb, setVcWeb] = useState('https://example.com');

  // Email fields
  const [mailTo, setMailTo] = useState('hello@example.com');
  const [mailSubject, setMailSubject] = useState('Quick hello');
  const [mailBody, setMailBody] = useState('Sent via UVORA QR Studio.');

  // SMS & Phone fields
  const [smsPhone, setSmsPhone] = useState('+1 555 014 2026');
  const [smsBody, setSmsBody] = useState('Hi! Checking in from UVORA.');
  const [callPhone, setCallPhone] = useState('+1 555 014 2026');

  // Calendar Event fields
  const [eventTitle, setEventTitle] = useState('Product Design Review');
  const [eventLocation, setEventLocation] = useState('Studio Room B');
  const [eventStart, setEventStart] = useState('2026-12-15T10:00');
  const [eventEnd, setEventEnd] = useState('2026-12-15T11:00');
  const [eventNotes, setEventNotes] = useState('Bring updated prototype checklist.');

  // Styling, Resolution & ECC
  const [ecLevel, setEcLevel] = useState<QrErrorCorrectionLevel>('M');
  const [exportSize, setExportSize] = useState<256 | 512 | 1024>(512);
  const [quietMargin, setQuietMargin] = useState<1 | 2 | 4>(2);
  const [darkColor, setDarkColor] = useState('#0A1124');
  const [lightColor, setLightColor] = useState('#FFFFFF');

  const [pngDataUrl, setPngDataUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const contrastWarning = useMemo(() => {
    const fg = parseColorInput(darkColor);
    const bg = parseColorInput(lightColor);
    if (!fg || !bg) return null;
    const report = calculateWcagContrast(fg.rgb, bg.rgb);
    const inverted = getRelativeLuminance(fg.rgb) > getRelativeLuminance(bg.rgb);
    if (inverted) {
      return `Foreground is lighter than background (${report.ratioLabel}). Many camera scanners fail on inverted QR codes.`;
    }
    if (report.ratio < 3.5) {
      return `Low contrast (${report.ratioLabel}). Keep at least 3.5:1 dark-on-light contrast for reliable scanning.`;
    }
    return null;
  }, [darkColor, lightColor]);

  const payload = useMemo(() => {
    if (mode === 'url') return urlValue.trim();
    if (mode === 'text') return textValue;
    if (mode === 'wifi') {
      return wifiSsid.trim()
        ? buildWifiQrPayload({
            ssid: wifiSsid,
            password: wifiPass,
            encryption: wifiEnc,
            hidden: wifiHidden,
          })
        : '';
    }
    if (mode === 'vcard') {
      return vcName.trim() || vcEmail.trim() || vcPhone.trim()
        ? buildVCardQrPayload({
            fullName: vcName,
            organization: vcOrg,
            phone: vcPhone,
            email: vcEmail,
            website: vcWeb,
          })
        : '';
    }
    if (mode === 'sms') {
      return buildSmsQrPayload({ phone: smsPhone, message: smsBody });
    }
    if (mode === 'phone') {
      return buildPhoneQrPayload(callPhone);
    }
    if (mode === 'event') {
      return buildCalendarEventQrPayload({
        title: eventTitle,
        location: eventLocation,
        startLocal: eventStart,
        endLocal: eventEnd,
        notes: eventNotes,
      });
    }
    return mailTo.trim()
      ? buildEmailQrPayload({ to: mailTo, subject: mailSubject, body: mailBody })
      : '';
  }, [
    mode,
    urlValue,
    textValue,
    wifiSsid,
    wifiPass,
    wifiEnc,
    wifiHidden,
    vcName,
    vcOrg,
    vcPhone,
    vcEmail,
    vcWeb,
    mailTo,
    mailSubject,
    mailBody,
    smsPhone,
    smsBody,
    callPhone,
    eventTitle,
    eventLocation,
    eventStart,
    eventEnd,
    eventNotes,
  ]);

  useEffect(() => {
    let active = true;
    if (!payload) {
      setPngDataUrl('');
      setSvgMarkup('');
      setQrError(null);
      return;
    }

    (async () => {
      try {
        const QRCode = await import('qrcode');
        const opts = {
          errorCorrectionLevel: ecLevel,
          margin: quietMargin,
          width: exportSize,
          color: { dark: darkColor, light: lightColor },
        };
        const [dataUrl, svg] = await Promise.all([
          QRCode.toDataURL(payload, opts),
          QRCode.toString(payload, { ...opts, type: 'svg' }),
        ]);
        if (!active) return;
        setPngDataUrl(dataUrl);
        setSvgMarkup(svg);
        setQrError(null);
      } catch (err) {
        if (!active) return;
        setPngDataUrl('');
        setSvgMarkup('');
        setQrError(
          err instanceof Error
            ? err.message
            : 'Payload is too long or could not be encoded as a QR code.'
        );
      }
    })();

    return () => {
      active = false;
    };
  }, [payload, ecLevel, quietMargin, exportSize, darkColor, lightColor]);

  const handleDownloadPng = async () => {
    if (!pngDataUrl) return;
    const response = await fetch(pngDataUrl);
    const blob = await response.blob();
    triggerBlobDownload(blob, `uvora-qr-${mode}-${exportSize}px.png`);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    triggerTextDownload(svgMarkup, `uvora-qr-${mode}.svg`, 'image/svg+xml;charset=utf-8');
  };

  const handleCopyPayload = async () => {
    if (!payload) return;
    const res = await copyTextSafely(payload);
    if (res.ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="QR code payload type"
        className="flex flex-wrap items-center gap-1.5"
      >
        {QR_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              mode === m.id
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Form Inputs & Styling */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
            {mode === 'url' && (
              <div className="space-y-1.5">
                <label htmlFor="qr-url" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                  Destination URL
                </label>
                <input
                  id="qr-url"
                  type="url"
                  value={urlValue}
                  onChange={(e) => setUrlValue(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                />
              </div>
            )}

            {mode === 'text' && (
              <div className="space-y-1.5">
                <label htmlFor="qr-text" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                  Plain Text Content
                </label>
                <textarea
                  id="qr-text"
                  rows={4}
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                  placeholder="Type any short text, note, or identifier…"
                  className="w-full p-3.5 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                />
              </div>
            )}

            {mode === 'wifi' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="qr-ssid" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                    Network Name (SSID)
                  </label>
                  <input
                    id="qr-ssid"
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="qr-enc" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                    Security
                  </label>
                  <select
                    id="qr-enc"
                    value={wifiEnc}
                    onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0D1324] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (No Password)</option>
                  </select>
                </div>
                {wifiEnc !== 'nopass' && (
                  <div className="space-y-1 sm:col-span-2">
                    <label htmlFor="qr-pass" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                      Wi-Fi Password
                    </label>
                    <input
                      id="qr-pass"
                      type="text"
                      value={wifiPass}
                      onChange={(e) => setWifiPass(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                    />
                  </div>
                )}
                <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wifiHidden}
                    onChange={(e) => setWifiHidden(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#2563EB]"
                  />
                  <span>Hidden network</span>
                </label>
              </div>
            )}

            {mode === 'vcard' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={vcName}
                  onChange={(e) => setVcName(e.target.value)}
                  placeholder="Full Name"
                  aria-label="Full Name"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <input
                  type="text"
                  value={vcOrg}
                  onChange={(e) => setVcOrg(e.target.value)}
                  placeholder="Organization"
                  aria-label="Organization"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <input
                  type="tel"
                  value={vcPhone}
                  onChange={(e) => setVcPhone(e.target.value)}
                  placeholder="Phone Number"
                  aria-label="Phone Number"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <input
                  type="email"
                  value={vcEmail}
                  onChange={(e) => setVcEmail(e.target.value)}
                  placeholder="Email Address"
                  aria-label="Email Address"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <input
                  type="url"
                  value={vcWeb}
                  onChange={(e) => setVcWeb(e.target.value)}
                  placeholder="Website URL"
                  aria-label="Website URL"
                  className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
              </div>
            )}

            {mode === 'email' && (
              <div className="space-y-3">
                <input
                  type="email"
                  value={mailTo}
                  onChange={(e) => setMailTo(e.target.value)}
                  placeholder="Recipient email"
                  aria-label="Recipient email"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <input
                  type="text"
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  placeholder="Subject"
                  aria-label="Email subject"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <textarea
                  rows={3}
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  placeholder="Message body"
                  aria-label="Email body"
                  className="w-full p-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
              </div>
            )}

            {mode === 'sms' && (
              <div className="space-y-3">
                <input
                  type="tel"
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                  placeholder="+1 555 014 2026"
                  aria-label="SMS recipient phone"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <textarea
                  rows={3}
                  value={smsBody}
                  onChange={(e) => setSmsBody(e.target.value)}
                  placeholder="Prefilled SMS message…"
                  aria-label="SMS message body"
                  className="w-full p-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
              </div>
            )}

            {mode === 'phone' && (
              <div className="space-y-1.5">
                <label htmlFor="qr-phone" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                  Phone Number (tel: URI)
                </label>
                <input
                  id="qr-phone"
                  type="tel"
                  value={callPhone}
                  onChange={(e) => setCallPhone(e.target.value)}
                  placeholder="+1 555 014 2026"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
              </div>
            )}

            {mode === 'event' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Event Title"
                  aria-label="Event Title"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <input
                  type="text"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Location"
                  aria-label="Event Location"
                  className="min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
                <div className="space-y-1">
                  <label htmlFor="qr-ev-start" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Start
                  </label>
                  <input
                    id="qr-ev-start"
                    type="datetime-local"
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="qr-ev-end" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    End
                  </label>
                  <input
                    id="qr-ev-end"
                    type="datetime-local"
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white"
                  />
                </div>
                <input
                  type="text"
                  value={eventNotes}
                  onChange={(e) => setEventNotes(e.target.value)}
                  placeholder="Short description"
                  aria-label="Event description"
                  className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                />
              </div>
            )}
          </div>

          {/* Styling, Resolution & Error Correction */}
          <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label htmlFor="qr-ec" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                Correction
              </label>
              <select
                id="qr-ec"
                value={ecLevel}
                onChange={(e) => setEcLevel(e.target.value as QrErrorCorrectionLevel)}
                className="w-full min-h-[38px] px-2 rounded-xl bg-white/85 dark:bg-[#0D1324] border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="qr-size" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                PNG Size
              </label>
              <select
                id="qr-size"
                value={exportSize}
                onChange={(e) => setExportSize(Number(e.target.value) as 256 | 512 | 1024)}
                className="w-full min-h-[38px] px-2 rounded-xl bg-white/85 dark:bg-[#0D1324] border border-slate-900/12 dark:border-white/12 text-xs font-mono text-[#0A1124] dark:text-white"
              >
                <option value={256}>256 px</option>
                <option value={512}>512 px</option>
                <option value={1024}>1024 px</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="qr-margin" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                Quiet Zone
              </label>
              <select
                id="qr-margin"
                value={quietMargin}
                onChange={(e) => setQuietMargin(Number(e.target.value) as 1 | 2 | 4)}
                className="w-full min-h-[38px] px-2 rounded-xl bg-white/85 dark:bg-[#0D1324] border border-slate-900/12 dark:border-white/12 text-xs font-mono text-[#0A1124] dark:text-white"
              >
                <option value={1}>Tight (1)</option>
                <option value={2}>Standard (2)</option>
                <option value={4}>Print (4)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="qr-dark" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                Dark
              </label>
              <input
                id="qr-dark"
                type="color"
                value={darkColor}
                onChange={(e) => setDarkColor(e.target.value)}
                className="h-[38px] w-full rounded-lg cursor-pointer bg-transparent"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="qr-light" className="block text-xs font-semibold text-[#0A1124] dark:text-white">
                Light
              </label>
              <input
                id="qr-light"
                type="color"
                value={lightColor}
                onChange={(e) => setLightColor(e.target.value)}
                className="h-[38px] w-full rounded-lg cursor-pointer bg-transparent"
              />
            </div>
          </div>

          {contrastWarning && (
            <div
              role="alert"
              className="rounded-xl p-3 border border-amber-500/35 bg-amber-500/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200"
            >
              <span className="inline-flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{contrastWarning}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setDarkColor('#0A1124');
                  setLightColor('#FFFFFF');
                }}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Restore High Contrast
              </button>
            </div>
          )}
        </div>

        {/* Right: Live Scannable QR Preview & Exports */}
        <div className="lg:col-span-5 rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-5 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex flex-col items-center justify-center min-h-[250px]">
            {qrError ? (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400 text-center">
                {qrError}
              </p>
            ) : pngDataUrl ? (
              <img
                src={pngDataUrl}
                alt={`Generated QR code for ${mode}`}
                className="w-56 h-56 sm:w-64 sm:h-64 rounded-2xl shadow-md border border-slate-900/10 dark:border-white/10 bg-white"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <QrCode className="w-12 h-12" aria-hidden="true" />
                <p className="text-xs">Enter content to generate a scannable QR code.</p>
              </div>
            )}
          </div>

          <div className="w-full space-y-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" size="sm" onClick={handleDownloadPng} disabled={!pngDataUrl}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG ({exportSize}px)</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDownloadSvg} disabled={!svgMarkup}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>SVG</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={handleCopyPayload} disabled={!payload}>
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Payload</span>
                  </>
                )}
              </Button>
            </div>
            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
              Generated 100% locally in your browser with automatic scannability contrast checking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
