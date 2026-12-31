import { defineConfig, devices, type Project } from "@playwright/test";

import { DESKTOP, SCHEMES, SMALL_PHONE, TABLET, WIDE, contextOptions, type Scheme, type Width } from "./e2e/production/matrix";
import { SMOKE_REVALIDATE_SECRET } from "./e2e/momentFixtures";
import { captureLooks, captureProjectName, type CaptureLook } from "./e2e/capture/captureParts";

const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE_URL);
const SMOKE = process.env.E2E_SMOKE === "1";
const PARITY = process.env.E2E_PARITY === "1";
const CAPTURE = process.env.E2E_CAPTURE === "1";
const FIGURE = process.env.E2E_FIGURE === "1";
const PHONE_BUDGET = process.env.E2E_PHONE_BUDGET === "1";
const CAPTURE_SPEC = /[\\/]e2e[\\/]capture[\\/]capture\.spec\.ts$/;
const FIGURE_SPEC = /[\\/]e2e[\\/]capture[\\/]figure\.spec\.ts$/;
const PARITY_SPEC = /[\\/]e2e[\\/]parity[\\/]monograph-parity\.spec\.ts$/;
const CRAFT_REVIEW_SPECS = /[\\/]e2e[\\/]craft-review(-checks|-held)?-unit\.spec\.ts$/;
const FEATURE_SMOKE_SPECS = /\.smoke\.spec\.ts$/;
const PHONE_SMOKE_SPEC = /[\\/]e2e[\\/]smoke\.spec\.ts$/;
const ALONE_SMOKE_SPECS = /\.alone\.spec\.ts$/;
const PARITY_WIDTHS: readonly Width[] = [SMALL_PHONE, TABLET, DESKTOP];
const CAPTURE_WIDTHS: readonly Width[] = [...PARITY_WIDTHS, WIDE];

const RUN_USE = {
  baseURL: BASE_URL,
  screenshot: "off",
  trace: "off",
  video: "off",
  actionTimeout: 30_000
} as const;

function pageProject(prefix: string, spec: RegExp, width: Width, scheme: Scheme): Project {
  return {
    name: `${prefix}-${width.key}-${scheme}`,
    testMatch: [spec],
    retries: 0,
    use: { ...devices[width.device], ...contextOptions(width, scheme), ...RUN_USE }
  };
}

const PARITY_PROJECTS: Project[] = PARITY_WIDTHS.flatMap((width) => SCHEMES.map((scheme) => pageProject("parity", PARITY_SPEC, width, scheme)));
const FIGURE_PROJECTS: Project[] = PARITY_WIDTHS.flatMap((width) => SCHEMES.map((scheme) => pageProject("figure", FIGURE_SPEC, width, scheme)));

function captureProject(width: Width, look: CaptureLook): Project {
  const contrast = look.contrast ? { contrast: "more" as const } : {};
  return { name: captureProjectName(width.key, look), testMatch: [CAPTURE_SPEC], retries: 0, use: { ...devices[width.device], ...contextOptions(width, look.scheme), ...contrast, ...RUN_USE } };
}

const PHONE_BUDGET_PROJECT: Project = { name: "phone-budget", testMatch: /phone-budget\.spec\.ts$/, retries: 0, outputDir: "test-results/phone-budget" };

const CAPTURE_PROJECTS: Project[] = CAPTURE_WIDTHS.flatMap((width) => captureLooks(width.key, SMALL_PHONE.key).map((look) => captureProject(width, look)));

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: Number(process.env.E2E_WORKERS ?? 2),
  retries: Number(process.env.E2E_RETRIES ?? 0),
  reporter: [["list"]],
  globalSetup: SMOKE && LOCAL ? "./e2e/smokeApi.ts" : PARITY ? "./e2e/parity/paritySetup.ts" : undefined,
  use: {
    baseURL: BASE_URL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure"
  },
  projects: [
    { name: "unit", testMatch: /-unit\.spec\.ts$/, testIgnore: CRAFT_REVIEW_SPECS },
    { name: "craft-review", testMatch: CRAFT_REVIEW_SPECS },
    { name: "desktop", testMatch: FEATURE_SMOKE_SPECS, use: { ...devices["Desktop Chrome"] } },
    { name: "phone", testMatch: PHONE_SMOKE_SPEC, use: { ...devices["Pixel 7"] } },
    { name: "alone", testMatch: ALONE_SMOKE_SPECS, use: { ...devices["Desktop Chrome"] } },
    ...(PARITY ? PARITY_PROJECTS : []),
    ...(CAPTURE ? CAPTURE_PROJECTS : []),
    ...(FIGURE ? FIGURE_PROJECTS : []),
    ...(PHONE_BUDGET ? [PHONE_BUDGET_PROJECT] : [])
  ],
  webServer:
    SMOKE && LOCAL
      ? {
          command: "npm run start",
          url: BASE_URL,
          reuseExistingServer: false,
          timeout: 120_000,
          env: { WEB_REVALIDATE_SECRET: SMOKE_REVALIDATE_SECRET }
        }
      : undefined
});
