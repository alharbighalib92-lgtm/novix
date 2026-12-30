export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

/** What's wrong with an email field, if anything: it's empty, or it isn't an address. */
export const emailError = (e: string) => (!e.trim() ? "co.err.required" : isEmail(e.trim()) ? null : "co.err.email");

/** Scrolls something into the middle of the screen, at once for visitors who prefer less motion. */
export const bringIntoView = (el: HTMLElement | null) =>
  el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });

/** Takes the visitor to the first field that needs fixing, once its message is on the page. */
export function showFirstError(form: HTMLElement | null) {
  requestAnimationFrame(() => {
    const field = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!field) return;
    field.focus({ preventScroll: true });
    bringIntoView(field);
  });
}
