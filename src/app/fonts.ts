import localFont from "next/font/local";

/*
 * Self-hosted brand fonts (SIL Open Font License), so builds never depend on reaching Google Fonts.
 * Same files Google serves: variable weights, split into "latin" and "latin-ext" subsets with Google's ranges.
 *
 * latin-ext carries the naira sign (₦, U+20A6), used in every price. Its faces are listed FIRST in the font stack
 * with no metric fallback, so ₦ is drawn in the brand font instead of being caught by the main face's fallback.
 * Thanks to unicode-range, browsers only download a latin-ext file on pages that use one of its characters.
 */
// next/font reads options at build time, so ranges must be literal strings (no shared constants).

export const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter",
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

export const interExt = localFont({
  src: "./fonts/inter-latin-ext.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-inter-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});

export const playfair = localFont({
  src: "./fonts/playfair-display-latin.woff2",
  weight: "400 900",
  display: "swap",
  variable: "--font-playfair",
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD" }],
});

export const playfairExt = localFont({
  src: "./fonts/playfair-display-latin-ext.woff2",
  weight: "400 900",
  display: "swap",
  variable: "--font-playfair-ext",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF" }],
});
