// There is no visitor-facing theme switch. Only store owners choose a mode (Dashboard → Settings),
// and it applies to their storefront. Every other page uses the default (light) theme.

/** Inline head script so the storefront renders in the owner's theme with no flash. */
export const storeThemeScript = (theme: string) =>
  `document.documentElement.classList.toggle('dark',${theme === "dark" ? "true" : "false"})`;

/** Root script: clears any dark class left over from the old per-visitor toggle. */
export const themeInitScript = `(function(){try{localStorage.removeItem('taylo-theme')}catch(e){}})()`;
