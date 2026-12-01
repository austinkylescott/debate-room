import { describe, expect, it } from "vite-plus/test";
import { captureOptions, extensionFor } from "./options.ts";

const cwd = "/repo";

describe("captureOptions", () => {
  it("defaults to full-page PNG at DPR 1 in node_modules", () => {
    expect(captureOptions({}, cwd)).toMatchObject({
      dir: "node_modules/.tmp/captures",
      format: "png",
      quality: 70,
      tile: false,
      dpr: 1,
    });
  });

  it("captures at DPR 2 under docs/redesign/, unless CAPTURE_DPR says otherwise", () => {
    expect(captureOptions({ CAPTURE_DIR: "docs/redesign/108/before" }, cwd).dpr).toBe(2);
    expect(captureOptions({ CAPTURE_DIR: "/repo/docs/redesign/108/after" }, cwd).dpr).toBe(2);
    expect(
      captureOptions({ CAPTURE_DIR: "docs/redesign/108/before", CAPTURE_DPR: "1" }, cwd).dpr,
    ).toBe(1);
    expect(captureOptions({ CAPTURE_DIR: "/tmp/caps" }, cwd).dpr).toBe(1);
  });

  it("reads format, quality and the viewport tile", () => {
    expect(
      captureOptions(
        { CAPTURE_FORMAT: "jpeg", CAPTURE_QUALITY: "60", CAPTURE_TILE: "viewport" },
        cwd,
      ),
    ).toMatchObject({ format: "jpeg", quality: 60, tile: true });
  });

  it("refuses an unknown format or tile", () => {
    expect(() => captureOptions({ CAPTURE_FORMAT: "webp" }, cwd)).toThrow(/CAPTURE_FORMAT/);
    expect(() => captureOptions({ CAPTURE_TILE: "grid" }, cwd)).toThrow(/CAPTURE_TILE/);
  });
});

describe("extensionFor", () => {
  it("writes png8 as PNG when it can quantize, else falls back to JPEG", () => {
    expect(extensionFor("png", false)).toBe("png");
    expect(extensionFor("png8", true)).toBe("png");
    expect(extensionFor("png8", false)).toBe("jpg");
    expect(extensionFor("jpeg", true)).toBe("jpg");
  });
});
