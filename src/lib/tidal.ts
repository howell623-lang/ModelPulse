import type { TidalProfile } from '../types/status.ts';

function smoothWave(hourUtc: number, peakHourUtc: number, widthHours: number): number {
  const diff = Math.min(
    Math.abs(hourUtc - peakHourUtc),
    24 - Math.abs(hourUtc - peakHourUtc),
  );
  return Math.exp(-(diff * diff) / (2 * widthHours * widthHours));
}

/**
 * Computes baseline tidal congestion (0-35) based on UTC hour and regional usage peaks.
 */
export function computeTidalCongestion(profile: TidalProfile, now: Date = new Date()): number {
  const hourUtc = now.getUTCHours() + now.getUTCMinutes() / 60;

  // US/EU workday & afternoon overlap peak (~16:30 UTC)
  const usEuWave =
    0.75 * smoothWave(hourUtc, 16.5, 4.0) +
    0.25 * smoothWave(hourUtc, 21.0, 2.5);

  // China daytime (UTC 02:00-09:30 -> CST 10:00-17:30) + evening peak (UTC 13:00 -> CST 21:00)
  const cnWave =
    0.7 * smoothWave(hourUtc, 6.0, 3.8) +
    0.55 * smoothWave(hourUtc, 13.0, 2.2);

  let intensity = 0;
  if (profile === 'us_eu') {
    intensity = Math.min(1, usEuWave);
  } else if (profile === 'cn') {
    intensity = Math.min(1, cnWave);
  } else {
    intensity = Math.min(1, 0.55 * usEuWave + 0.45 * cnWave);
  }

  // Baseline range: 6 (off-peak) to 34 (peak)
  return Math.round(6 + intensity * 28);
}
