// The device's IANA time zone; UTC when the device does not say or names one the runtime does not know.
export function deviceTimeZone(): string {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  try {
    if (zone) {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return zone;
    }
  } catch {
    // an unknown zone such as "Etc/Unknown"
  }
  return "UTC";
}
