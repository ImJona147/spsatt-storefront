import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@spree/sdk", () => ({ createClient }));

import {
  getClient,
  getConfig,
  getWholesaleClient,
  initSpreeNext,
  resetClient,
} from "../config";

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("SPREE_INTERNAL_API_URL", "");
  vi.stubEnv("SPREE_WHOLESALE_CHANNEL", "");
  vi.stubEnv("SPREE_WHOLESALE_PUBLISHABLE_KEY", "");
  resetClient();
  createClient.mockReset();
  createClient.mockImplementation((config) => ({
    configuredBaseUrl: config.baseUrl,
  }));
});

describe("server-to-server API routing", () => {
  it("keeps the public API when no internal address is configured", () => {
    initSpreeNext({
      baseUrl: "https://api.example",
      publishableKey: "pk_example",
    });
    expect(createClient).toHaveBeenCalledWith({
      baseUrl: "https://api.example",
      publishableKey: "pk_example",
    });
  });

  it("routes both the SDK and secondary clients through the internal address", () => {
    vi.stubEnv("SPREE_INTERNAL_API_URL", " http://backend:3000 ");
    vi.stubEnv("SPREE_API_URL", "https://api.example");
    vi.stubEnv("SPREE_PUBLISHABLE_KEY", "pk_example");

    getClient();

    expect(createClient).toHaveBeenCalledWith({
      baseUrl: "http://backend:3000",
      publishableKey: "pk_example",
    });
    expect(getConfig().baseUrl).toBe("http://backend:3000");
    expect(process.env.SPREE_API_URL).toBe("https://api.example");
  });

  it("keeps wholesale requests on their own channel with the same internal API", () => {
    vi.stubEnv("SPREE_INTERNAL_API_URL", "http://backend:3000");
    vi.stubEnv("SPREE_WHOLESALE_CHANNEL", "wholesale");
    vi.stubEnv("SPREE_WHOLESALE_PUBLISHABLE_KEY", "pk_wholesale");
    initSpreeNext({
      baseUrl: "https://api.example",
      publishableKey: "pk_example",
    });

    getWholesaleClient();

    expect(createClient).toHaveBeenLastCalledWith({
      baseUrl: "http://backend:3000",
      publishableKey: "pk_wholesale",
      channel: "wholesale",
    });
  });

  it("ignores whitespace-only overrides", () => {
    vi.stubEnv("SPREE_INTERNAL_API_URL", "   ");
    initSpreeNext({
      baseUrl: "https://api.example",
      publishableKey: "pk_example",
    });
    expect(getConfig().baseUrl).toBe("https://api.example");
  });
});
