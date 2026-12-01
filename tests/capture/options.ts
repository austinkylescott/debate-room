// Reads `vp run capture`'s environment options. See tests/capture/README.md.
import { relative, resolve, sep } from "node:path";

export type CaptureFormat = "png" | "png8" | "jpeg";

export interface CaptureOptions {
  dir: string;
  only: RegExp | null;
  format: CaptureFormat;
  /** JPEG quality, 1–100. */
  quality: number;
  /** Also write `<name>--top.<ext>`, the first viewport only. */
  tile: boolean;
  dpr: number;
}

/** Evidence for a PR lives under docs/redesign/ and is looked at by people: sharp by default. */
export function isEvidenceDir(dir: string, cwd = process.cwd()) {
  const rel = relative(cwd, resolve(cwd, dir));
  return rel.split(sep).join("/").startsWith("docs/redesign/");
}

export function captureOptions(
  env: Record<string, string | undefined>,
  cwd = process.cwd(),
): CaptureOptions {
  const dir = env.CAPTURE_DIR ?? "node_modules/.tmp/captures";
  const format = (env.CAPTURE_FORMAT ?? "png") as CaptureFormat;
  if (!["png", "png8", "jpeg"].includes(format))
    throw new Error(`CAPTURE_FORMAT must be png, png8 or jpeg, not "${format}"`);
  if (env.CAPTURE_TILE && env.CAPTURE_TILE !== "viewport")
    throw new Error(`CAPTURE_TILE takes only "viewport", not "${env.CAPTURE_TILE}"`);
  return {
    dir,
    only: env.CAPTURE_ONLY ? new RegExp(env.CAPTURE_ONLY) : null,
    format,
    quality: Number(env.CAPTURE_QUALITY ?? 70),
    tile: env.CAPTURE_TILE === "viewport",
    dpr: Number(env.CAPTURE_DPR ?? (isEvidenceDir(dir, cwd) ? 2 : 1)),
  };
}

/** The file extension a format writes; png8 falls back to JPEG when it can't quantize. */
export function extensionFor(format: CaptureFormat, canQuantize: boolean) {
  return format === "jpeg" || (format === "png8" && !canQuantize) ? "jpg" : "png";
}
