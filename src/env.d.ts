/// <reference types="astro/client" />

interface Window {
  __HTLB_HERO_ANIMATED__?: boolean;
  __HTLB_GLOBAL_EVENTS__?: boolean;
  __HTLB_SHARE_LISTENER__?: boolean;
  __HTLB_OPEN_SHARE_CARD__?: (payload: any) => void;
  __HTLB_SEARCH_INDEX__?: any[];
  __HTLB_SEARCH_KEYDOWN__?: boolean;
  __HTLB_SEARCH_CUSTOM_EVT__?: boolean;
  __HTLB_OPEN_SEARCH__?: (opts?: { query?: string; vnLawOnly?: boolean }) => void;
}
