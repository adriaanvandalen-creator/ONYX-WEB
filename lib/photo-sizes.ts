/**
 * Photo widths for next/image. On a phone, a tall frame shows a narrow slice of
 * a wide photo, so the width the browser needs depends on the height of the
 * frame. Screens with three or more dots per pixel get a smaller multiple:
 * the extra detail is not visible there, and the file is much lighter.
 */
export const FULL_SCREEN = "(max-width: 767px) and (min-resolution: 2.5dppx) 64vh, (max-width: 767px) 100vh, (max-aspect-ratio: 3/2) 150vh, 100vw";

/** Page headers: roughly two thirds of the screen high. */
export const PAGE_HEADER = "(max-width: 767px) and (min-resolution: 2.5dppx) 130vw, (max-width: 767px) 160vw, 100vw";
