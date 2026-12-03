import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import ja from "@/messages/ja.json";
import zh from "@/messages/zh.json";

function keysOf(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return keysOf(v as Record<string, unknown>, path);
    }
    return [path];
  });
}

describe("multilingual message catalogs", () => {
  it("keeps en/ja/zh key parity", () => {
    const enKeys = keysOf(en).sort();
    const jaKeys = keysOf(ja).sort();
    const zhKeys = keysOf(zh).sort();
    expect(jaKeys).toEqual(enKeys);
    expect(zhKeys).toEqual(enKeys);
  });

  it("renders Japanese and Chinese brand strings without empty values", () => {
    expect(ja.common.brand).toBeTruthy();
    expect(zh.common.brand).toBeTruthy();
    expect(ja.home.heroTitle.length).toBeGreaterThan(2);
    expect(zh.home.heroTitle.length).toBeGreaterThan(2);
    expect(ja.tutorProfile.bookSticky).toBeTruthy();
    expect(zh.automation.title).toBeTruthy();
  });

  it("includes booking and dashboard copy in all locales", () => {
    for (const catalog of [en, ja, zh]) {
      expect(catalog.booking.confirmButton).toBeTruthy();
      expect(catalog.dashboard.title).toBeTruthy();
      expect(catalog.billing.checkout).toBeTruthy();
      expect(catalog.automation.simulateReminder).toBeTruthy();
    }
  });
});
