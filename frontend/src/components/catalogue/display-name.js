export function formatProductName(name) {
  const raw = String(name || "").trim();
  if (/^brass terminsal$/i.test(raw)) {
    return "Brass Terminals";
  }
  return raw;
}
