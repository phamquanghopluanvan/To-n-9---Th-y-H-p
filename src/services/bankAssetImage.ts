/** Resolve bundled bank figures only when exporting Word, keeping the bank JS small. */
const imageCache = new Map<string, Promise<string>>();
export function resolveBankAssetImage(source: string): Promise<string> {
  if (!/^\/assets\/ck1-an-giang-2627\/[a-f0-9]+\.(?:png|jpe?g)$/.test(source)) {
    return Promise.resolve(source);
  }
  const cached = imageCache.get(source);
  if (cached) return cached;
  const pending = (async () => {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Không tải được hình minh họa (${response.status}).`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const ext = source.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return `data:image/${ext};base64,${btoa(binary)}`;
  })();
  imageCache.set(source, pending);
  pending.catch(() => imageCache.delete(source));
  return pending;
}
