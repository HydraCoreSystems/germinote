/** Web preview only, used to render design screenshots. The web build is never shipped and sells nothing. */
export const storeName = "Google Play";
export type Plans = Record<string, string>;
export function startIap(onChange: (pro: boolean) => void): () => void {
  if (globalThis.localStorage?.getItem("germinote.previewPro") === "1") onChange(true);
  return () => undefined;
}
export async function loadPlans(): Promise<Plans> { throw new Error("No store in the web preview"); }
export async function buy(_sku: string): Promise<void> { throw new Error("No store in the web preview"); }
export async function restore(): Promise<boolean> { return false; }
export async function manage(): Promise<void> {}
