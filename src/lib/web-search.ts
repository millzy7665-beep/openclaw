// SPDX-FileCopyrightText: Copyright (c) 2026 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

export type WebSearchProvider = "brave" | "gemini" | "tavily";

export interface WebSearchConfig {
  provider: WebSearchProvider;
  fetchEnabled: boolean;
}

export interface WebSearchProviderMetadata {
  provider: WebSearchProvider;
  label: string;
  helpUrl: string;
  credentialEnv: string;
  pluginEntry: string;
  policyPreset: string;
}

export const BRAVE_API_KEY_ENV = "BRAVE_API_KEY";
export const GEMINI_API_KEY_ENV = "GEMINI_API_KEY";
export const TAVILY_API_KEY_ENV = "TAVILY_API_KEY";
export const WEB_SEARCH_PROVIDER_ENV = "NEMOCLAW_WEB_SEARCH_PROVIDER";
export const DEFAULT_GEMINI_WEB_SEARCH_MODEL = "gemini-2.5-flash";

const WEB_SEARCH_PROVIDERS: Record<WebSearchProvider, WebSearchProviderMetadata> = {
  brave: {
    provider: "brave",
    label: "Brave Search",
    helpUrl: "https://api.search.brave.com/app/keys",
    credentialEnv: BRAVE_API_KEY_ENV,
    pluginEntry: "brave",
    policyPreset: "brave",
  },
  gemini: {
    provider: "gemini",
    label: "Google Gemini",
    helpUrl: "https://aistudio.google.com/app/apikey",
    credentialEnv: GEMINI_API_KEY_ENV,
    pluginEntry: "google",
    policyPreset: "gemini",
  },
  tavily: {
    provider: "tavily",
    label: "Tavily",
    helpUrl: "https://app.tavily.com",
    credentialEnv: TAVILY_API_KEY_ENV,
    pluginEntry: "tavily",
    policyPreset: "tavily",
  },
};

export function encodeDockerJsonArg(value: unknown): string {
  return Buffer.from(JSON.stringify(value ?? {}), "utf8").toString("base64");
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function listWebSearchProviders(): WebSearchProviderMetadata[] {
  return Object.values(WEB_SEARCH_PROVIDERS);
}

export function parseWebSearchProvider(value: unknown): WebSearchProvider | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  return Object.hasOwn(WEB_SEARCH_PROVIDERS, normalized)
    ? (normalized as WebSearchProvider)
    : null;
}

export function getWebSearchProvider(provider: WebSearchProvider): WebSearchProviderMetadata {
  return WEB_SEARCH_PROVIDERS[provider];
}

export function normalizeWebSearchConfig(value: unknown): WebSearchConfig | null {
  if (!isObject(value) || value.fetchEnabled !== true) return null;
  return {
    provider: parseWebSearchProvider(value.provider) || "brave",
    fetchEnabled: true,
  };
}

export function getWebSearchExposureWarningLines(provider: WebSearchProvider): string[] {
  const { label } = getWebSearchProvider(provider);
  return [
    `NemoClaw will store the ${label} API key in sandbox OpenClaw config.`,
    "The OpenClaw agent will be able to read that key.",
  ];
}

export function buildWebSearchConfigFragment(
  config: WebSearchConfig | null,
  apiKey: string | null,
): Record<string, unknown> {
  const normalized = normalizeWebSearchConfig(config);
  if (!normalized) return {};

  const { pluginEntry } = getWebSearchProvider(normalized.provider);
  return {
    plugins: {
      entries: {
        [pluginEntry]: {
          enabled: true,
          config: {
            webSearch: {
              ...(apiKey ? { apiKey } : {}),
            },
          },
        },
      },
    },
    tools: {
      web: {
        search: {
          enabled: true,
          provider: normalized.provider,
        },
        fetch: {
          enabled: true,
        },
      },
    },
  };
}

export function buildWebSearchDockerConfig(
  config: WebSearchConfig | null,
  apiKey: string | null,
): string {
  return encodeDockerJsonArg(buildWebSearchConfigFragment(config, apiKey));
}
