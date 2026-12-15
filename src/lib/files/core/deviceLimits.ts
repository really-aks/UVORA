/**
 * Shared device-tier memory & file-size limits for UVORA File & Document Studio.
 * Protects mobile Android/iOS browsers against tab OOM crashes while giving
 * desktop browsers higher ceilings. 100% pure & deterministic for unit testing.
 */

export type DeviceProfileTier = 'mobile' | 'desktop';

export interface DeviceEnvironmentProbe {
  innerWidth?: number;
  deviceMemoryGb?: number;
  coarsePointer?: boolean;
}

export interface DeviceFileLimits {
  tier: DeviceProfileTier;
  /** Non-blocking warning threshold for a single uploaded file */
  softWarningBytes: number;
  /** Hard intake ceiling for PDF, ZIP, and Office files */
  standardHardLimitBytes: number;
  /** Hard intake ceiling for spreadsheet/table files */
  tableHardLimitBytes: number;
  /** Hard intake ceiling for passive single-shot Web Crypto file hashing */
  checksumHardLimitBytes: number;
  /** Combined RAM ceiling across a multi-file batch (Merge / ZIP Create / Images->PDF) */
  totalBatchLimitBytes: number;
  /** Maximum total uncompressed output allowed when inspecting/extracting archives */
  maxZipUncompressedBytes: number;
  /** Maximum single XML/text entry inflated from ZIP/Office containers */
  maxSingleXmlEntryBytes: number;
  /** Maximum archive entries allowed before triggering zip-bomb guard */
  maxZipEntryCount: number;
  /** Maximum PDF pages rasterized in a single PDF->Images batch at 2x scale */
  maxPdfImageExportPagesHighDpi: number;
  /** Maximum PDF pages rasterized in a single PDF->Images batch at 1x scale */
  maxPdfImageExportPagesStandardDpi: number;
  /** Default DOM page size for paginated table viewports */
  tableRowsPerPage: number;
  /** Maximum canvas backing dimension along either edge */
  maxCanvasEdgePx: number;
  /** Maximum devicePixelRatio cap for PDF canvas rendering */
  maxCanvasDpr: number;
}

const MB = 1024 * 1024;

export const MOBILE_FILE_LIMITS: Readonly<DeviceFileLimits> = Object.freeze({
  tier: 'mobile',
  softWarningBytes: 10 * MB,
  standardHardLimitBytes: 25 * MB,
  tableHardLimitBytes: 15 * MB,
  checksumHardLimitBytes: 50 * MB,
  totalBatchLimitBytes: 40 * MB,
  maxZipUncompressedBytes: 40 * MB,
  maxSingleXmlEntryBytes: 12 * MB,
  maxZipEntryCount: 2_000,
  maxPdfImageExportPagesHighDpi: 20,
  maxPdfImageExportPagesStandardDpi: 40,
  tableRowsPerPage: 50,
  maxCanvasEdgePx: 4096,
  maxCanvasDpr: 2,
});

export const DESKTOP_FILE_LIMITS: Readonly<DeviceFileLimits> = Object.freeze({
  tier: 'desktop',
  softWarningBytes: 20 * MB,
  standardHardLimitBytes: 50 * MB,
  tableHardLimitBytes: 30 * MB,
  checksumHardLimitBytes: 150 * MB,
  totalBatchLimitBytes: 100 * MB,
  maxZipUncompressedBytes: 100 * MB,
  maxSingleXmlEntryBytes: 12 * MB,
  maxZipEntryCount: 5_000,
  maxPdfImageExportPagesHighDpi: 60,
  maxPdfImageExportPagesStandardDpi: 120,
  tableRowsPerPage: 100,
  maxCanvasEdgePx: 4096,
  maxCanvasDpr: 2,
});

/**
 * Resolves whether the current runtime should use the conservative mobile
 * memory profile (`max-width: 768px`, `deviceMemory <= 4 GB`, or coarse touch pointer).
 */
export function detectDeviceProfileTier(probe?: DeviceEnvironmentProbe): DeviceProfileTier {
  if (probe) {
    if (typeof probe.innerWidth === 'number' && probe.innerWidth <= 768) {
      return 'mobile';
    }
    if (typeof probe.deviceMemoryGb === 'number' && probe.deviceMemoryGb > 0 && probe.deviceMemoryGb <= 4) {
      return 'mobile';
    }
    if (probe.coarsePointer === true) {
      return 'mobile';
    }
    return 'desktop';
  }

  if (typeof window === 'undefined') {
    return 'desktop';
  }

  const innerWidth = window.innerWidth;
  const nav = window.navigator as Navigator & { deviceMemory?: number };
  const deviceMemoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : undefined;
  const coarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;

  return detectDeviceProfileTier({ innerWidth, deviceMemoryGb, coarsePointer });
}

export function getDeviceFileLimits(
  tierOrProbe?: DeviceProfileTier | DeviceEnvironmentProbe
): Readonly<DeviceFileLimits> {
  const tier: DeviceProfileTier =
    tierOrProbe === 'mobile' || tierOrProbe === 'desktop'
      ? tierOrProbe
      : detectDeviceProfileTier(tierOrProbe);
  return tier === 'mobile' ? MOBILE_FILE_LIMITS : DESKTOP_FILE_LIMITS;
}
