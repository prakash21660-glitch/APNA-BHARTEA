export type SmartNativeAdPosition = 'top' | 'bottom';

export type SmartNativeAdMode = 'demo' | 'real';

export interface SmartNativeAdPlacementConfig {
  id: string;
  screenName: string;
  enabled: boolean;
  position: SmartNativeAdPosition;
  /** Reserved height in px/dp for mobile & narrow window widths */
  mobileHeightPx: number;
  /** Reserved height in px/dp for tablet & large window widths */
  tabletHeightPx: number;
  /** Available window width threshold (px) where tablet height applies */
  tabletBreakpointPx: number;
  /** Optional max width (px) to cap and center on very wide screens; null = 100% width */
  maxWidthPx?: number | null;
  topNavVisible: boolean;
  bottomNavVisible: boolean;
  fixedBehavior: boolean;
  reserveSpace: boolean;
  mode: SmartNativeAdMode;
  adUnitIds?: {
    android?: string;
    ios?: string;
    web?: string;
  };
}

/**
 * Centralized per-screen Smart Native Ad Placement registry.
 * Add or update each screen's configuration independently without modifying other screens.
 */
export const SMART_NATIVE_AD_PLACEMENTS: Record<
  string,
  SmartNativeAdPlacementConfig
> = {
  'post-reader-bottom': {
    id: 'post-reader-bottom',
    screenName: 'Post Reader Content',
    enabled: true,
    position: 'bottom',
    mobileHeightPx: 150,
    tabletHeightPx: 150,
    tabletBreakpointPx: 768,
    maxWidthPx: null,
    topNavVisible: true,
    bottomNavVisible: false,
    fixedBehavior: true,
    reserveSpace: true,
    mode: 'demo',
  },
  'animation-video-bottom': {
    id: 'animation-video-bottom',
    screenName: 'Double Click / Animation Video',
    enabled: true,
    position: 'bottom',
    mobileHeightPx: 150,
    tabletHeightPx: 150,
    tabletBreakpointPx: 768,
    maxWidthPx: null,
    topNavVisible: true,
    bottomNavVisible: false,
    fixedBehavior: true,
    reserveSpace: true,
    mode: 'demo',
  },
  'post-pdf-bottom': {
    id: 'post-pdf-bottom',
    screenName: 'Post / Animation PDF Notes',
    enabled: true,
    position: 'bottom',
    mobileHeightPx: 150,
    tabletHeightPx: 150,
    tabletBreakpointPx: 768,
    maxWidthPx: null,
    topNavVisible: true,
    bottomNavVisible: false,
    fixedBehavior: true,
    reserveSpace: true,
    mode: 'demo',
  },
  'coin-game-top': {
    id: 'coin-game-top',
    screenName: 'Coin Game Top',
    enabled: true,
    position: 'top',
    mobileHeightPx: 150,
    tabletHeightPx: 250,
    tabletBreakpointPx: 768,
    maxWidthPx: null,
    topNavVisible: false,
    bottomNavVisible: true,
    fixedBehavior: true,
    reserveSpace: true,
    mode: 'demo',
  },
  'attendance-google-form-bottom': {
    id: 'attendance-google-form-bottom',
    screenName: 'Attendance Google Form',
    enabled: true,
    position: 'bottom',
    mobileHeightPx: 150,
    tabletHeightPx: 150,
    tabletBreakpointPx: 768,
    maxWidthPx: null,
    topNavVisible: true,
    bottomNavVisible: false,
    fixedBehavior: true,
    reserveSpace: true,
    mode: 'demo',
  },
};

export function getSmartNativeAdConfig(
  placementId: string
): SmartNativeAdPlacementConfig | null {
  return SMART_NATIVE_AD_PLACEMENTS[placementId] ?? null;
}

/**
 * Computes reserved ad height based on the actual available window width
 * (handles phones, tablets, split-screen, foldables, and resizing).
 */
export function resolveSmartNativeAdHeight(
  config: SmartNativeAdPlacementConfig,
  windowWidth: number
): number {
  return windowWidth >= config.tabletBreakpointPx
    ? config.tabletHeightPx
    : config.mobileHeightPx;
}
