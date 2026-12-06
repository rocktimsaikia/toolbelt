// One landing page per target language, generated with quicktype. Page copy lives in
// tools.ts, guides.ts, and faq.ts; these are only the generator settings and the sample.
import type { LanguageName } from "quicktype-core";

export type Codegen = {
  lang: LanguageName;
  // Shown in the output panel header
  label: string;
  rendererOptions: Record<string, string | boolean>;
  rootName: string;
  sample: string;
};

export const CODEGEN = {
  "json-to-go": {
    lang: "go",
    label: "Go",
    rendererOptions: { "just-types": true },
    rootName: "Repository",
    sample: `{
  "id": 1296269,
  "full_name": "octo/hello-world",
  "private": false,
  "stargazers_count": 80,
  "topics": ["api", "demo"],
  "owner": { "login": "octo", "id": 1 },
  "license": null,
  "pushed_at": "2026-01-26T19:06:43Z"
}
`,
  },
  "json-to-csharp": {
    lang: "cs",
    label: "C#",
    rendererOptions: {
      features: "attributes-only",
      "array-type": "list",
      namespace: "App",
    },
    rootName: "Order",
    sample: `{
  "orderId": "A-1042",
  "placedAt": "2026-03-02T09:15:00Z",
  "customer": { "name": "Ann Lee", "email": "ann@example.com" },
  "items": [
    { "sku": "MUG-01", "qty": 2, "price": 12.5 },
    { "sku": "TEE-07", "qty": 1, "price": 20, "giftWrap": true }
  ],
  "paid": true
}
`,
  },
  "json-to-java": {
    lang: "java",
    label: "Java",
    rendererOptions: { "just-types": true, package: "com.example" },
    rootName: "Customer",
    sample: `{
  "id": 501,
  "firstName": "Raj",
  "lastName": "Patel",
  "vip": false,
  "balance": 149.99,
  "address": { "street": "12 High St", "city": "Leeds", "postcode": "LS1 4AP" },
  "phones": ["+44 113 496 0000"]
}
`,
  },
  "json-to-pydantic": {
    lang: "python",
    label: "Python, Pydantic",
    rendererOptions: {
      "just-types": true,
      "pydantic-base-model": true,
    },
    rootName: "WeatherReport",
    sample: `{
  "city": "Toronto",
  "observed_at": "2026-02-10T14:00:00Z",
  "temp_c": -4.5,
  "humidity": 71,
  "conditions": ["snow", "wind"],
  "wind": { "speed_kmh": 22, "direction": "NW" },
  "alerts": null
}
`,
  },
  "json-to-zod": {
    lang: "typescript-zod",
    label: "TypeScript, Zod",
    rendererOptions: {},
    rootName: "User",
    sample: `{
  "id": "usr_8f2k",
  "name": "Ann",
  "email": "ann@example.com",
  "plan": "pro",
  "createdAt": "2026-01-15T10:00:00Z",
  "teams": [
    { "id": 7, "role": "admin" },
    { "id": 9, "role": "member", "invitedBy": "usr_1a2b" }
  ]
}
`,
  },
  "json-to-rust": {
    lang: "rust",
    label: "Rust",
    rendererOptions: { density: "dense", "leading-comments": false },
    rootName: "Config",
    sample: `{
  "name": "api-server",
  "port": 8080,
  "debug": false,
  "database": { "url": "postgres://localhost/app", "pool_size": 10 },
  "allowed_origins": ["https://example.com"],
  "rate_limit": { "requests": 100, "per_seconds": 60 }
}
`,
  },
} as const satisfies Record<string, Codegen>;

export type CodegenSlug = keyof typeof CODEGEN;

export const codegenSlugs = Object.keys(CODEGEN) as CodegenSlug[];
