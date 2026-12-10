// The browser reads the object URL when the download starts, so it is released a moment later
const REVOKE_DELAY_MS = 1000;

/** Saves a file generated in the browser (REQ-033: nothing goes to a server). */
export function downloadFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
