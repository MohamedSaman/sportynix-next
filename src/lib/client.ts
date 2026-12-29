import { fetchWithAuth, isNetworkError } from "./api";
import { baseUrl } from "./config";

/* eslint-disable @typescript-eslint/no-explicit-any -- API responses are read defensively */
export type Json = any;

/** Turns any backend error body into one readable sentence. */
export function errorText(data: Json, fallback = "Something went wrong. Please try again."): string {
  if (!data) return fallback;
  if (typeof data === "string") return data.length < 300 && !data.trim().startsWith("<") ? data : fallback;
  if (Array.isArray(data)) return errorText(data[0], fallback);
  for (const key of ["detail", "error", "message", "non_field_errors"]) {
    if (data[key]) return errorText(data[key], fallback);
  }
  const first = Object.values(data)[0];
  return first ? errorText(first, fallback) : fallback;
}

export class ApiError extends Error {
  /** True when the request may or may not have reached the server. */
  offline: boolean;
  status: number;
  constructor(message: string, status = 0, offline = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.offline = offline;
  }
}

export async function api<T = Json>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: Json
): Promise<T> {
  let response: Response;
  try {
    response = await fetchWithAuth(
      `${baseUrl}/api/${path}`,
      { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) },
      20000
    );
  } catch (error) {
    if (isNetworkError(error)) {
      throw new ApiError("No connection to Sportynix. Check your internet and try again.", 0, true);
    }
    throw new ApiError(error instanceof Error ? error.message : "Something went wrong.");
  }
  const text = await response.text();
  let data: Json = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new ApiError(
      response.status === 429 ? "Too many requests. Please wait a minute." : errorText(data),
      response.status
    );
  }
  return data as T;
}

export const rows = (data: Json): Json[] => (Array.isArray(data) ? data : data?.results || []);

/** Reads every page of a paginated list (up to a safe limit). */
export async function allRows(path: string): Promise<Json[]> {
  const out: Json[] = [];
  for (let page = 1; page <= 10; page++) {
    const data = await api(`${path}${path.includes("?") ? "&" : "?"}page=${page}`);
    out.push(...rows(data));
    if (Array.isArray(data) || !data?.next) break;
  }
  return out;
}

/** UUID that also works on older phones without crypto.randomUUID. */
export function uuid(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => ("0" + b.toString(16)).slice(-2)).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const niceDate = (value?: string | null) => {
  if (!value) return "";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/** Same check as the mobile app; the backend makes the final decision. */
export const INVALID_ID = "Enter a valid NIC (981234567V or 199812345678) or Board ID (VAV-1001)";
export function isPlayerId(raw: string): boolean {
  const nic = raw.toUpperCase().replace(/[\s\-.]+/g, "");
  const board = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^([0-9]{9}|[0-9]{12})[VX]?$/.test(nic) || (/^[A-Z]{2,6}[A-Z0-9]{3,24}$/.test(board) && /[0-9]/.test(board));
}
