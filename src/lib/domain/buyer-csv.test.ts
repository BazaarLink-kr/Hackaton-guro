import { describe, expect, it } from "vitest";
import { buyerCsvTemplate, decodeCsvBytes, parseBuyerCsv, parseCsv, toCsv } from "./buyer-csv";

const SEGMENTS = [
  { id: "s1", name: "드럭스토어 도매" },
  { id: "s2", name: "EC 셀러" },
];

describe("parseCsv", () => {
  it("handles BOM, quotes, escaped quotes, commas, newlines and CRLF", () => {
    const text = '﻿a,b,c\r\n"x, y","he said ""hi""","line1\nline2"\r\n\r\nlast,,\n';
    expect(parseCsv(text)).toEqual([
      ["a", "b", "c"],
      ["x, y", 'he said "hi"', "line1\nline2"],
      ["last", "", ""],
    ]);
  });

  it("round-trips through toCsv", () => {
    const rows = [["회사, 주식", 'q"q', "a\nb"], ["", "x", ""]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("parseBuyerCsv", () => {
  it("parses the template and matches segment by name", () => {
    const r = parseBuyerCsv(buyerCsvTemplate("드럭스토어 도매"), SEGMENTS);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].segmentId).toBe("s1");
    expect(r.rows[0].errors).toEqual([]);
  });

  it("accepts English headers, flags errors, in-file duplicates and existing names", () => {
    const csv = [
      "company,segment,email,extra",
      "A社,ec 셀러,a@example.jp,",
      "B社,없는세그먼트,bad-email,",
      "A社,EC 셀러,,",
      ",EC 셀러,,",
      "기존사,EC 셀러,,",
    ].join("\n");
    const r = parseBuyerCsv(csv, SEGMENTS, ["기존사"]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.unknownHeaders).toEqual(["extra"]);
    const [a, b, dup, empty, existing] = r.rows;
    expect(a.errors).toEqual([]);
    expect(a.segmentId).toBe("s2");
    expect(b.errors.join()).toContain("없는세그먼트");
    expect(b.errors.join()).toContain("이메일");
    expect(dup.errors.join()).toContain("2행");
    expect(empty.errors.join()).toContain("회사명");
    expect(existing.existing).toBe(true);
    expect(existing.errors).toEqual([]);
  });

  it("rejects missing required headers and empty data", () => {
    expect(parseBuyerCsv("회사명,담당자\nA,B", SEGMENTS).ok).toBe(false);
    expect(parseBuyerCsv("회사명,세그먼트\n", SEGMENTS).ok).toBe(false);
    expect(parseBuyerCsv("", SEGMENTS).ok).toBe(false);
  });
});

describe("decodeCsvBytes", () => {
  it("decodes UTF-8 and falls back to EUC-KR", () => {
    expect(decodeCsvBytes(new TextEncoder().encode("회사명").buffer as ArrayBuffer)).toBe("회사명");
    // "회사" in EUC-KR
    const euckr = new Uint8Array([0xc8, 0xb8, 0xbb, 0xe7]);
    expect(decodeCsvBytes(euckr.buffer)).toBe("회사");
  });
});
