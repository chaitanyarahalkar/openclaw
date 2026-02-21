import { describe, expect, it } from "vitest";
import type { OpenClawConfig } from "../config/config.js";
import { resolveCliBackendConfig } from "./cli-backends.js";

describe("resolveCliBackendConfig reliability merge", () => {
  it("deep-merges reliability watchdog overrides for codex", () => {
    const cfg = {
      agents: {
        defaults: {
          cliBackends: {
            "codex-cli": {
              command: "codex",
              reliability: {
                watchdog: {
                  resume: {
                    noOutputTimeoutMs: 42_000,
                  },
                },
              },
            },
          },
        },
      },
    } satisfies OpenClawConfig;

    const resolved = resolveCliBackendConfig("codex-cli", cfg);

    expect(resolved).not.toBeNull();
    expect(resolved?.config.reliability?.watchdog?.resume?.noOutputTimeoutMs).toBe(42_000);
    // Ensure defaults are retained when only one field is overridden.
    expect(resolved?.config.reliability?.watchdog?.resume?.noOutputTimeoutRatio).toBe(0.3);
    expect(resolved?.config.reliability?.watchdog?.resume?.minMs).toBe(60_000);
    expect(resolved?.config.reliability?.watchdog?.resume?.maxMs).toBe(180_000);
    expect(resolved?.config.reliability?.watchdog?.fresh?.noOutputTimeoutRatio).toBe(0.8);
  });

  it("routes openai-codex through codex backend defaults", () => {
    const resolved = resolveCliBackendConfig("openai-codex");

    expect(resolved).not.toBeNull();
    expect(resolved?.id).toBe("openai-codex");
    expect(resolved?.config.command).toBe("codex");
    expect(resolved?.config.output).toBe("jsonl");
  });

  it("lets openai-codex inherit codex-cli overrides, then apply provider-specific overrides", () => {
    const cfg = {
      agents: {
        defaults: {
          cliBackends: {
            "codex-cli": {
              command: "/usr/local/bin/codex-custom",
              args: ["exec", "--json"],
            },
            "openai-codex": {
              args: ["exec", "--json", "--sandbox", "workspace-write"],
            },
          },
        },
      },
    } as unknown as OpenClawConfig;

    const resolved = resolveCliBackendConfig("openai-codex", cfg);

    expect(resolved).not.toBeNull();
    expect(resolved?.config.command).toBe("/usr/local/bin/codex-custom");
    expect(resolved?.config.args).toEqual(["exec", "--json", "--sandbox", "workspace-write"]);
  });
});
