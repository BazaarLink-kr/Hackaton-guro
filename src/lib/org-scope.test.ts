import { describe, expect, it } from "vitest";
import {
  assessmentScope,
  buyerScope,
  buyerUpsertWhere,
  draftScope,
  orderScope,
  outreachScope,
  paymentScope,
  productScope,
  quoteScope,
  segmentScope,
  segmentUpsertWhere,
} from "./org-scope";

describe("org scopes", () => {
  it("roots filter by organizationId", () => {
    expect(productScope("o1")).toEqual({ organizationId: "o1" });
    expect(buyerScope("o1")).toEqual({ organizationId: "o1" });
    expect(segmentScope("o1")).toEqual({ organizationId: "o1" });
  });
  it("assessment and draft follow the product", () => {
    expect(assessmentScope("o1")).toEqual({ product: { organizationId: "o1" } });
    expect(draftScope("o1")).toEqual({ assessment: { product: { organizationId: "o1" } } });
  });
  it("outreach requires both the buyer and the assessed product to be in the company", () => {
    expect(outreachScope("o1")).toEqual({ buyer: { organizationId: "o1" }, assessment: { product: { organizationId: "o1" } } });
  });
  it("quote, order and payment wrap the outreach scope", () => {
    expect(quoteScope("o1")).toEqual({ outreach: outreachScope("o1") });
    expect(orderScope("o1")).toEqual({ outreach: outreachScope("o1") });
    expect(paymentScope("o1")).toEqual({ order: orderScope("o1") });
  });
});

describe("upsert keys are company-scoped", () => {
  it("buyer company name is unique only within a company", () => {
    expect(buyerUpsertWhere("o1", "도쿄 코스메")).toEqual({ organizationId_companyName: { organizationId: "o1", companyName: "도쿄 코스메" } });
  });
  it("segment name is unique only within a company", () => {
    expect(segmentUpsertWhere("o1", "도매")).toEqual({ organizationId_name: { organizationId: "o1", name: "도매" } });
  });
});
