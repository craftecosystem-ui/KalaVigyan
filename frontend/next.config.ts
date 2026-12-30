import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import type { NextConfig } from "next";

import { OFFLINE_WORKER, OFFLINE_WORKER_OFF } from "./lib/exhibitOffline";
import { doorsInBuild } from "./lib/server/exploreRoutes";
import { handmadePictures } from "./lib/server/handmadePictures";
import { handmadeSourceCounts } from "./lib/server/handmadeSourceCounts";

const isProduction = process.env.NODE_ENV === "production";

export const MONOGRAPHS_FOLDER = join(__dirname, "public", "monographs");
export const BUILT_PAGE_FILE = "index.html";
export const KIT_FOLDER = "kit";
export const NOT_BUILT_PAGES: readonly string[] = [KIT_FOLDER, "kutch-ajrakh"];
export const BUILT_FOLDER_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BuiltMonographRewrite = { source: string; destination: string };

export function handmadeMonographs(folder: string = MONOGRAPHS_FOLDER): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && BUILT_FOLDER_NAME.test(entry.name) && entry.name !== KIT_FOLDER)
    .filter((entry) => existsSync(join(folder, entry.name, BUILT_PAGE_FILE)))
    .map((entry) => entry.name)
    .sort();
}

export function builtMonographs(folder: string = MONOGRAPHS_FOLDER): string[] {
  return handmadeMonographs(folder).filter((name) => !NOT_BUILT_PAGES.includes(name));
}

export function anyCase(name: string): string {
  return [...name].map((letter) => (/[a-z]/.test(letter) ? `[${letter}${letter.toUpperCase()}]` : letter)).join("");
}

export function builtMonographRewrite(name: string): BuiltMonographRewrite {
  return { source: `/crafts/:slug(${anyCase(name)})`, destination: `/monographs/${name}` };
}

const BUILT_MONOGRAPHS = builtMonographs();

export const ELEVENLABS_CONNECT_SOURCES = ["wss://livekit.rtc.elevenlabs.io", "https://livekit.rtc.elevenlabs.io"];
export const GOOGLE_IDENTITY_SOURCE = "https://accounts.google.com/gsi/";
export const MEDIA_BUCKET_ORIGIN = "https://kalavigyan-media-626159998512.s3.ap-south-1.amazonaws.com";

export const WEB_PICTURE_SOURCE = "https:";
export const APPROVED_MONOGRAPHS = "/monographs/:path*";
export const FIRST_SHEET_ROUTES = "/monographs/kit/first/*";
export const SERVED_KIT_CSS = "./public/monographs/kit/monograph.css";
export const IMAGE_SOURCES = ["'self'", "data:", MEDIA_BUCKET_ORIGIN, WEB_PICTURE_SOURCE];
export const TURNSTILE_SOURCE = "https://challenges.cloudflare.com";
export const FRAME_SOURCES = [GOOGLE_IDENTITY_SOURCE, TURNSTILE_SOURCE];

export const GOOGLE_FONTS_STYLE_SOURCE = "https://fonts.googleapis.com";
export const GOOGLE_FONTS_FILE_SOURCE = "https://fonts.gstatic.com";

export const SCRIPT_SOURCES = ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'", "blob:", GOOGLE_IDENTITY_SOURCE, TURNSTILE_SOURCE];
export const STYLE_SOURCES = ["'self'", "'unsafe-inline'", GOOGLE_IDENTITY_SOURCE, GOOGLE_FONTS_STYLE_SOURCE];
export const FONT_SOURCES = ["'self'", "data:", GOOGLE_FONTS_FILE_SOURCE];

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  ["script-src", ...SCRIPT_SOURCES].join(" "),
  ["style-src", ...STYLE_SOURCES].join(" "),
  ["font-src", ...FONT_SOURCES].join(" "),
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ["frame-src", ...FRAME_SOURCES].join(" "),
  ["connect-src 'self'", GOOGLE_IDENTITY_SOURCE, ...ELEVENLABS_CONNECT_SOURCES, MEDIA_BUCKET_ORIGIN].join(" "),
  ["img-src", ...IMAGE_SOURCES].join(" "),
  `media-src 'self' ${MEDIA_BUCKET_ORIGIN}`
].join("; ");

export const SCAN_ROUTES = "/scans/:piece";
export const CAMERA_FEATURES = ["xr-spatial-tracking"];
export const USDZ_FILES = "/scans/:folder/:file(.+\\.usdz)";

export function permissionsPolicy(ownOrigin: readonly string[] = []): string {
  const features: [string, string][] = [
    ["microphone", "(self)"],
    ["camera", "()"],
    ["geolocation", "()"],
    ["clipboard-write", "(self)"],
    ["autoplay", "(self)"],
    ["accelerometer", "()"],
    ["gyroscope", "()"],
    ["magnetometer", "()"],
    ["payment", "()"],
    ["usb", "()"],
    ["xr-spatial-tracking", "()"]
  ];
  return features.map(([feature, allowed]) => `${feature}=${ownOrigin.includes(feature) ? "(self)" : allowed}`).join(", ");
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: permissionsPolicy() }
];

export const PICTURE_WIDTHS = [330, 500, 960, 1280, 1920];
export const PICTURE_QUALITIES = [80];
export const PICTURE_CACHE_SECONDS = 31_536_000;

function exhibitOfflineRewrites() {
  return process.env.EXHIBIT_OFFLINE === "off" ? [{ source: OFFLINE_WORKER, destination: OFFLINE_WORKER_OFF }] : [];
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    deviceSizes: PICTURE_WIDTHS,
    imageSizes: [],
    qualities: PICTURE_QUALITIES,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: PICTURE_CACHE_SECONDS
  },
  env: {
    NEXT_PUBLIC_BUILD_NUMBER: process.env.NEXT_PUBLIC_BUILD_NUMBER || process.env.GITHUB_RUN_NUMBER || "",
    NEXT_PUBLIC_BUILT_MONOGRAPHS: BUILT_MONOGRAPHS.join(","),
    NEXT_PUBLIC_HANDMADE_MONOGRAPHS: handmadeMonographs().join(","),
    NEXT_PUBLIC_HANDMADE_PICTURES: JSON.stringify(handmadePictures(MONOGRAPHS_FOLDER, handmadeMonographs())),
    NEXT_PUBLIC_HANDMADE_SOURCES: JSON.stringify(handmadeSourceCounts(MONOGRAPHS_FOLDER, BUILT_MONOGRAPHS)),
    NEXT_PUBLIC_EXPLORE_DOORS: doorsInBuild(join(__dirname, "app")).join(",")
  },
  experimental: {
    proxyTimeout: 300_000
  },
  outputFileTracingIncludes: {
    [FIRST_SHEET_ROUTES]: [SERVED_KIT_CSS]
  },
  turbopack: {
    root: __dirname
  },
  async rewrites() {
    return { beforeFiles: [...BUILT_MONOGRAPHS.map(builtMonographRewrite), ...exhibitOfflineRewrites()], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...securityHeaders,
          ...(isProduction ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : [])
        ]
      },
      { source: SCAN_ROUTES, headers: [{ key: "Permissions-Policy", value: permissionsPolicy(CAMERA_FEATURES) }] },
      { source: USDZ_FILES, headers: [{ key: "Content-Type", value: "model/vnd.usdz+zip" }] },
      { source: APPROVED_MONOGRAPHS, headers: [{ key: "X-Robots-Tag", value: "noindex" }] }
    ];
  }
};

export default nextConfig;
