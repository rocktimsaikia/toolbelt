import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  webpack(config, { isServer, webpack }) {
    // quicktype-core imports fs only to read input files by path, which the browser
    // tools never do (they pass JSON strings), so stub it out of client bundles
    if (!isServer) {
      const manifestPath = require.resolve("pdfjs-dist/package.json");
      const pdfjs = dirname(manifestPath);
      const { version } = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        version: string;
      };
      config.plugins.push({
        apply(compiler: typeof webpack.Compiler.prototype) {
          compiler.hooks.thisCompilation.tap(
            "LocalPdfAssets",
            (compilation: typeof webpack.Compilation.prototype) => {
              compilation.hooks.processAssets.tap(
                {
                  name: "LocalPdfAssets",
                  stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL,
                },
                () => {
                  const emit = (path: string) =>
                    compilation.emitAsset(
                      `static/local-pdf/${version}/${path}`,
                      new webpack.sources.RawSource(readFileSync(join(pdfjs, path))),
                    );
                  emit("legacy/build/pdf.worker.min.mjs");
                  for (const folder of ["cmaps", "iccs", "standard_fonts", "wasm"]) {
                    for (const file of readdirSync(join(pdfjs, folder), {
                      withFileTypes: true,
                    })) {
                      if (file.isFile()) emit(`${folder}/${file.name}`);
                    }
                  }
                },
              );
            },
          );
        },
      });
      config.resolve.fallback = { ...config.resolve.fallback, fs: false };
    }
    return config;
  },
  async headers() {
    // Pages go through Next; static files get the same header from public/_headers
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The combined text page was split into one page per tool
      { source: "/text-tools", destination: "/case-converter", permanent: true },
      // The multi-format converter was split into one page per conversion; JSON to YAML
      // was its default, so old links land on the closest match
      { source: "/yamlc", destination: "/json-to-yaml", permanent: true },
      { source: "/data-format-converter", destination: "/json-to-yaml", permanent: true },
    ];
  },
};

export default nextConfig;
