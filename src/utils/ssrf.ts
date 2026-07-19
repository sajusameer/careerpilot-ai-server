import dns from "dns";
import { promisify } from "util";

const lookup = promisify(dns.lookup);

/**
 * Checks if the given IP address is private, loopback, link-local, unique local or un-routable.
 */
export const isPrivateIP = (ip: string): boolean => {
  // Normalize loopback, un-specified IPv4
  if (ip === "0.0.0.0") return true;

  // IPv4 validation
  const ipv4Match = ip.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4Match) {
    const [, o1, o2] = ipv4Match.map(Number);
    if (o1 === 127) return true; // Loopback (127.0.0.0/8)
    if (o1 === 10) return true; // Private Class A (10.0.0.0/8)
    if (o1 === 172 && o2 >= 16 && o2 <= 31) return true; // Private Class B (172.16.0.0/12)
    if (o1 === 192 && o2 === 168) return true; // Private Class C (192.168.0.0/16)
    if (o1 === 169 && o2 === 254) return true; // Link-local (169.254.0.0/16)
    if (o1 >= 224) return true; // Multicast / reserved
    return false;
  }

  // IPv6 validation
  const ipv6 = ip.toLowerCase().trim();
  if (ipv6 === "::1" || ipv6 === "0:0:0:0:0:0:0:1") return true; // Loopback
  if (ipv6 === "::" || ipv6 === "0:0:0:0:0:0:0:0") return true; // Unspecified
  if (ipv6.startsWith("fe80:")) return true; // Link-local
  if (ipv6.startsWith("fc00:") || ipv6.startsWith("fd00:")) return true; // Unique local (ULA)
  if (ipv6.startsWith("ff00:")) return true; // Multicast
  return false;
};

/**
 * Validates a URL against SSRF vulnerabilities by resolving DNS hostname.
 */
export const validateUrlForSSRF = async (urlString: string): Promise<string> => {
  const parsedUrl = new URL(urlString);
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("Invalid protocol. Only HTTP and HTTPS are allowed.");
  }

  const hostname = parsedUrl.hostname;
  
  // Directly reject common private hostnames before resolving
  const lowerHostname = hostname.toLowerCase();
  if (
    lowerHostname === "localhost" ||
    lowerHostname === "loopback" ||
    lowerHostname.endsWith(".local") ||
    lowerHostname.endsWith(".internal")
  ) {
    throw new Error("Access to local network hostnames is forbidden.");
  }

  // Resolve DNS to get IP
  try {
    const { address } = await lookup(hostname);
    if (isPrivateIP(address)) {
      throw new Error("Access to private or local network addresses is forbidden.");
    }
    return address;
  } catch (err: any) {
    throw new Error(err.message || "Failed to resolve hostname.");
  }
};

interface FetchResult {
  data: Buffer;
  contentType: string;
}

/**
 * Safely fetches remote resources, enforcing size limits and AbortController timeouts.
 */
export const safeFetchUrl = async (urlString: string, maxBytes: number = 5 * 1024 * 1024, timeoutMs: number = 5000): Promise<FetchResult> => {
  // Validate URL to protect against SSRF
  await validateUrlForSSRF(urlString);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(urlString, {
      signal: controller.signal,
      headers: {
        "User-Agent": "CareerPilot-AI-Resume-Analyzer/1.0",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Failed to fetch remote URL: HTTP status ${response.status}`);
    }

    const contentType = response.headers.get("content-type") || "application/octet-stream";
    
    // Check Content-Length header first if available
    const contentLengthStr = response.headers.get("content-length");
    if (contentLengthStr) {
      const contentLength = parseInt(contentLengthStr, 10);
      if (contentLength > maxBytes) {
        throw new Error(`Response size exceeds the maximum limit of ${maxBytes / (1024 * 1024)} MB.`);
      }
    }

    // Process chunk stream to avoid memory exhaustion
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("Response body is empty or unreadable.");
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.length;
      if (totalBytes > maxBytes) {
        throw new Error(`Response payload size exceeds the maximum limit of ${maxBytes / (1024 * 1024)} MB.`);
      }
      chunks.push(value);
    }

    // Concatenate chunks to Buffer
    const concatenated = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      concatenated.set(chunk, offset);
      offset += chunk.length;
    }

    return {
      data: Buffer.from(concatenated.buffer),
      contentType,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      throw new Error("Request timed out while downloading the remote resume URL.");
    }
    throw err;
  }
};
