export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(date: Date | string, locale: string = "en") {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-JO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}
