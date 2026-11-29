import { describe, expect, it } from "vitest";
import { getHexApiRoute } from "@/lib/api";

describe("getHexApiRoute", () => {
  it("routes legacy API paths through the owning service", () => {
    expect(getHexApiRoute("/auth/login", "/api/v1")).toEqual({
      baseURL: "/api/v1/core/",
      url: "auth/login",
    });
  });

  it("strips an existing API prefix before routing", () => {
    expect(getHexApiRoute("/api/v1/auth/me", "http://localhost:8081/api/v1")).toEqual({
      baseURL: "http://localhost:8081/api/v1/core/",
      url: "auth/me",
    });
  });

  it("preserves an explicit service prefix without duplicating it", () => {
    expect(getHexApiRoute("/api/v1/connect/videos/public", "/api/v1")).toEqual({
      baseURL: "/api/v1/",
      url: "connect/videos/public",
    });
  });

  it("does not match service routes by a partial prefix", () => {
    expect(getHexApiRoute("/statistics", "/api/v1")).toEqual({
      baseURL: "/api/v1/core/",
      url: "statistics",
    });
  });

  it("routes system performance metrics to S1", () => {
    expect(getHexApiRoute("/admin/rendimiento", "/api/v1")).toEqual({
      baseURL: "/api/v1/core/",
      url: "admin/rendimiento",
    });
  });
});
