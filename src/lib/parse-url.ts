export type Decoded = {
  kind: "base64" | "jwt";
  text: string;
  isUrl: boolean;
};

export type ParamKind = "tracking" | "redirect" | "secret";

export type QueryParam = {
  key: string;
  value: string;
  raw: string;
  isUrl: boolean;
  decoded?: Decoded;
  kind?: ParamKind;
  // What the parameter is, such as "Google Ads click ID"
  label?: string;
};

export type PathSegment = {
  value: string;
  decoded?: Decoded;
};

export type ParsedUrl = {
  href: string;
  schemeAdded: boolean;
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  port: string;
  defaultPort: boolean;
  origin: string;
  pathname: string;
  pathSegments: PathSegment[];
  params: QueryParam[];
  hash: string;
  hashParams: QueryParam[];
  hashDecoded?: Decoded;
  // The same URL with tracking parameters removed from the query string
  cleanHref: string;
  trackingCount: number;
  // Credentials, tokens, and signatures that would leak if the URL were shared
  secrets: string[];
};

// ponytail: well-known ad and email trackers only. Ambiguous keys such as ref or si stay
// off the list, since sites also use them for real features.
const TRACKING: Record<string, string> = {
  fbclid: "Facebook / Meta click ID",
  gclid: "Google Ads click ID",
  gbraid: "Google Ads click ID",
  wbraid: "Google Ads click ID",
  dclid: "Google Display click ID",
  _ga: "Google Analytics cross-domain ID",
  _gl: "Google Analytics cross-domain ID",
  msclkid: "Microsoft Ads click ID",
  ttclid: "TikTok click ID",
  twclid: "X (Twitter) click ID",
  li_fat_id: "LinkedIn click ID",
  igshid: "Instagram share ID",
  igsh: "Instagram share ID",
  yclid: "Yandex click ID",
  mc_cid: "Mailchimp campaign ID",
  mc_eid: "Mailchimp subscriber ID",
  _hsenc: "HubSpot email tracking",
  _hsmi: "HubSpot email tracking",
  __hstc: "HubSpot visitor tracking",
  __hssc: "HubSpot visitor tracking",
  __hsfp: "HubSpot visitor tracking",
  mkt_tok: "Marketo email tracking",
};

const REDIRECT_KEYS = new Set([
  "redirect",
  "redirect_uri",
  "redirect_url",
  "redirecturl",
  "redirect_to",
  "return",
  "return_to",
  "returnto",
  "return_url",
  "returnurl",
  "next",
  "url",
  "continue",
  "dest",
  "destination",
  "goto",
  "target",
  "callback",
  "callback_url",
]);

const SECRET_KEYS = new Set([
  "token",
  "access_token",
  "id_token",
  "refresh_token",
  "auth",
  "api_key",
  "apikey",
  "key",
  "secret",
  "client_secret",
  "password",
  "passwd",
  "pwd",
  "sig",
  "signature",
  "x-amz-signature",
  "x-amz-security-token",
  "x-amz-credential",
]);

function classify(key: string, value: string): Pick<QueryParam, "kind" | "label"> {
  const k = key.toLowerCase();
  if (k.startsWith("utm_")) return { kind: "tracking", label: "Campaign tracking (UTM)" };
  if (TRACKING[k]) return { kind: "tracking", label: TRACKING[k] };
  if (SECRET_KEYS.has(k) && value) return { kind: "secret", label: "Secret or token" };
  if (REDIRECT_KEYS.has(k) && (isUrl(value) || value.startsWith("/"))) {
    return { kind: "redirect", label: "Redirect target" };
  }
  return {};
}

const DEFAULT_PORTS: Record<string, string> = {
  "http:": "80",
  "https:": "443",
  "ws:": "80",
  "wss:": "443",
  "ftp:": "21",
};

// Query strings treat "+" as a space; paths and raw base64 do not.
function safeDecode(value: string, plusAsSpace = true) {
  try {
    return decodeURIComponent(plusAsSpace ? value.replace(/\+/g, " ") : value);
  } catch {
    return value;
  }
}

const isUrl = (value: string) => /^https?:\/\/\S+$/i.test(value);

export function base64ToText(value: string) {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  try {
    const bytes = Uint8Array.from(
      atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)),
      (c) => c.charCodeAt(0),
    );
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    // Control characters mean binary data, not text
    // biome-ignore lint/suspicious/noControlCharactersInRegex: that is the point
    return /[\x00-\x08\x0e-\x1f\x7f]/.test(text) ? null : text;
  } catch {
    return null;
  }
}

function prettyJson(text: string) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return null;
  }
}

// ponytail: heuristic, not proof. Plain words like "newsletter" are valid base64 alphabet,
// so we require 8+ chars and a decode to printable UTF-8; random bytes almost never pass.
export function detectEncoded(value: string): Decoded | undefined {
  const jwt = value.match(/^([\w-]+)\.([\w-]+)\.[\w-]*$/);
  if (jwt) {
    const header = prettyJson(base64ToText(jwt[1]) ?? "");
    const payload = prettyJson(base64ToText(jwt[2]) ?? "");
    if (header && payload) {
      return { kind: "jwt", text: `${header}\n${payload}`, isUrl: false };
    }
  }
  if (value.length < 8 || value.length % 4 === 1) return undefined;
  if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(value)) return undefined;
  const text = base64ToText(value);
  if (!text?.trim()) return undefined;
  return { kind: "base64", text: prettyJson(text) ?? text, isUrl: isUrl(text) };
}

function parseQuery(query: string): QueryParam[] {
  return query
    .replace(/^[?#]/, "")
    .split("&")
    .filter(Boolean)
    .map((pair) => {
      const [rawKey, ...rest] = pair.split("=");
      const rawValue = rest.join("=");
      const value = safeDecode(rawValue);
      const key = safeDecode(rawKey);
      return {
        key,
        value,
        raw: pair,
        isUrl: isUrl(value),
        decoded: detectEncoded(safeDecode(rawValue, false)),
        ...classify(key, value),
      };
    });
}

export function parseUrl(input: string): ParsedUrl {
  const trimmed = input.trim();
  // ponytail: bare "example.com/x" gets https://, anything with a scheme is taken as-is
  const schemeAdded = !/^[a-z][a-z\d+.-]*:/i.test(trimmed);
  const url = new URL(schemeAdded ? `https://${trimmed}` : trimmed);
  // new URL() percent-encodes spaces into the host, so "not a url" would parse. Web hosts
  // need a dot, apart from localhost and IP addresses; other schemes are taken as-is.
  if (/^(https?|wss?|ftp):$/.test(url.protocol)) {
    const host = url.hostname;
    const looksLikeHost =
      host === "localhost" || host.startsWith("[") || /^[^%.]+(\.[^%.]+)+$/.test(host);
    if (!looksLikeHost) throw new TypeError(`"${safeDecode(host)}" isn't a valid host`);
  }
  const hash = url.hash.replace(/^#/, "");
  // Hash routers (#/page?x=1) and OAuth fragments (#access_token=...) carry params too
  const hashQuery = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : hash;
  // "=" that is only base64 padding does not make key=value pairs
  const hashHasParams =
    hashQuery.includes("=") && !/^[A-Za-z0-9+/_-]+={1,2}$/.test(hashQuery);

  const params = parseQuery(url.search);
  const hashParams = hashHasParams ? parseQuery(hashQuery) : [];
  const kept = params.filter((p) => p.kind !== "tracking").map((p) => p.raw);
  const base = url.href.slice(0, url.href.length - url.search.length - url.hash.length);
  const username = safeDecode(url.username);
  const password = safeDecode(url.password);
  const secrets = [
    ...(password ? ["password"] : []),
    ...[...params, ...hashParams].filter((p) => p.kind === "secret").map((p) => p.key),
  ];

  return {
    href: url.href,
    schemeAdded,
    protocol: url.protocol.replace(/:$/, ""),
    username,
    password,
    hostname: url.hostname,
    port: url.port || DEFAULT_PORTS[url.protocol] || "",
    defaultPort: !url.port,
    origin: url.origin === "null" ? "" : url.origin,
    pathname: safeDecode(url.pathname, false),
    pathSegments: url.pathname
      .split("/")
      .filter(Boolean)
      .map((segment) => {
        const value = safeDecode(segment, false);
        return { value, decoded: detectEncoded(value) };
      }),
    params,
    hash: safeDecode(hash),
    hashParams,
    hashDecoded: hashHasParams ? undefined : detectEncoded(safeDecode(hash, false)),
    cleanHref: `${base}${kept.length ? `?${kept.join("&")}` : ""}${url.hash}`,
    trackingCount: params.length - kept.length,
    secrets,
  };
}
