export const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export function countdown(sec: number): string {
  if (sec <= 5) return "Sekarang";
  const s = Math.round(sec);
  if (s >= 3600) return `${Math.floor(s / 3600)}j ${Math.floor((s % 3600) / 60)}m`;
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function timeAgo(iso: string): string {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? "baru saja" : `${m} mnt lalu`;
}

export const MODE_LABEL = { KRL: "KRL", KA_BANDARA: "KA YIA", TRANSJOGJA: "TransJogja" } as const;

export function weatherEmoji(code?: number): string {
  if (code == null) return "🌤️";
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 95) return "⛈️";
  if (code >= 80) return "🌦️";
  if (code >= 51) return "🌧️";
  return "🌤️";
}
