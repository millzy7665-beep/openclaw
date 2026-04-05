// Verify sandbox names stay validated and out of raw shell command strings.
import fs from "fs";
import path from "path";
import { describe, it, expect } from "vitest";

describe("sandboxName command hardening in onboard.js", () => {
  const src = fs.readFileSync(
    path.join(import.meta.dirname, "..", "bin", "lib", "onboard.js"),
    "utf-8",
  );

  it("re-validates sandboxName at the createSandbox boundary", () => {
    expect(src).toMatch(/const sandboxName = sandboxNameOverride\s*\?\s*validateSandboxName\(/);
  });

  it("runs setup-dns-proxy.sh through the argv helper instead of bash -c interpolation", () => {
    expect(src).toMatch(/runFile\("bash",\s*\[path\.join\(SCRIPTS, "setup-dns-proxy\.sh"\),/);
  });

  it("probes dashboard readiness through runCaptureOpenshell argv arguments", () => {
    expect(src).toMatch(
      /runCaptureOpenshell\(\s*\[\s*"sandbox",\s*"exec",\s*sandboxName,\s*"curl",\s*"-sf",\s*`http:\/\/localhost:\$\{CONTROL_UI_PORT\}\/`\s*\]/,
    );
  });

  it("does not have raw sandboxName interpolation in run or runCapture template literals", () => {
    // Match run()/runCapture() calls that span multiple lines and contain
    // template literals, so multiline invocations are not missed.
    const callPattern = /\b(run|runCapture)\s*\(\s*`([^`]*)`/g;
    const violations = [];
    let match;
    while ((match = callPattern.exec(src)) !== null) {
      const template = match[2];
      if (template.includes("${sandboxName}") && !template.includes("shellQuote(sandboxName)")) {
        const line = src.slice(0, match.index).split("\n").length;
        violations.push(`Line ${line}: ${match[0].slice(0, 120).trim()}`);
      }
    }
    expect(violations).toEqual([]);
  });
});
