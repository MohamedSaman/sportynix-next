import { getSportynixApiBaseUrl } from "@/lib/sportynix-auth";

export interface SlotAvailabilityItem {
  start: string;
  end: string;
  raw_start: string;
  raw_end: string;
  slot_key: string;
  duration: number;
  available: boolean;
  disabled_reason?: string | null;
  is_past_time?: boolean;
  is_fully_booked?: boolean;
  is_held?: boolean;
  is_partially_held?: boolean;
  available_courts?: number;
  total_courts?: number;
}

export interface BookingSlotPayload {
  start_time: string;
  end_time: string;
  duration: number;
  price: number;
}

export interface CreateBrowserBookingPayload {
  complexId: number;
  gameId: number;
  bookingDate: string;
  bookingType?: "Normal" | "Permanent";
  paymentMethod: string;
  selectedDays?: number[];
  slots: BookingSlotPayload[];
}

export interface BookingCountsByType {
  all?: number;
  upcoming?: number;
  confirmed?: number;
  pending?: number;
  playing?: number;
  completed?: number;
  cancelled?: number;
  "no-show"?: number;
}

export interface BookingHistoryCounts {
  normal?: BookingCountsByType;
  permanent?: BookingCountsByType;
}

export interface BookingHistoryResponse {
  count?: number;
  next?: string | null;
  previous?: string | null;
  counts?: BookingHistoryCounts;
  results?: BookingApiRecord[];
}

export interface BookingApiRecord {
  id: number;
  venue?: string;
  sport?: string;
  court?: string;
  date?: string;
  formatted_date?: string;
  booking_date?: string;
  time?: string;
  duration?: string | number;
  price?: number | string;
  formatted_price?: string;
  status?: string;
  booking_status?: string;
  state?: string;
  status_display?: string;
  image?: string;
  sport_image?: string;
  location?: string;
  venue_address?: string;
  players?: number;
  qrCode?: boolean;
  qr_code?: string | null;
  start_time?: string;
  end_time?: string;
  venue_id?: number;
  sport_id?: number;
  review_id?: string;
  review_rating?: number;
  user_id?: number;
  user_full_name?: string;
  user_name?: string;
  user_email?: string;
  user_phone?: string;
  user_number?: string;
  is_permanent?: boolean;
  permanent_source_id?: number;
  permanent_source?: { id?: number } | null;
  booked_date?: string;
  created_at?: string;
  complex_id?: number | { id?: number; name?: string; address?: string };
  game_id?: number | { id?: number; name?: string; image?: string };
  can_cancel?: boolean;
  [key: string]: unknown;
}

export interface BookingHistoryItem {
  id: string;
  venue: string;
  sport: string;
  court: string;
  date: string;
  time: string;
  duration: string;
  price: number;
  formattedPrice: string;
  status: string;
  image: string | null;
  location: string;
  players: number;
  qrCode: boolean;
  qrCodeValue: string | null;
  startTime: string;
  endTime: string;
  bookingDate: string;
  venueId: number | null;
  sportId: number | null;
  canCancel: boolean;
  isPermanent: boolean;
}

export interface BookingQrResponse {
  qr_code: string;
  venue?: string;
  sport?: string;
  time?: string;
}

function buildHeaders(accessToken: string, contentType = true) {
  return {
    Accept: "application/json",
    Authorization: `Bearer ${accessToken}`,
    ...(contentType ? { "Content-Type": "application/json" } : {}),
  };
}

async function readResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function getErrorMessage(body: unknown, fallback: string) {
  if (typeof body === "string" && body.trim()) {
    return body;
  }

  if (!body || typeof body !== "object") {
    return fallback;
  }

  const record = body as Record<string, unknown>;
  const direct = record.error || record.detail || record.message;
  if (typeof direct === "string" && direct.trim()) {
    return direct;
  }

  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string" && value.trim()) {
      return key === "non_field_errors" ? value : `${key.replace(/_/g, " ")}: ${value}`;
    }

    if (Array.isArray(value) && typeof value[0] === "string") {
      return key === "non_field_errors"
        ? value[0]
        : `${key.replace(/_/g, " ")}: ${value[0]}`;
    }
  }

  return fallback;
}

async function postJson<T>(
  path: string,
  accessToken: string,
  body: Record<string, unknown>,
) {
  const response = await fetch(`${getSportynixApiBaseUrl()}${path}`, {
    method: "POST",
    headers: buildHeaders(accessToken),
    cache: "no-store",
    body: JSON.stringify(body),
  });

  const payload = await readResponseBody(response);
  if (!response.ok) {
    throw new Error(getErrorMessage(payload, `Request failed (${response.status})`));
  }

  return payload as T;
}

export async function holdVenueSlot(
  accessToken: string,
  payload: {
    sportId: number;
    date: string;
    startTime: string;
    endTime: string;
    isPermanent?: boolean;
    selectedDays?: number[];
  },
) {
  return postJson<{ success: boolean }>("/api/hold_slot/", accessToken, {
    sport_id: payload.sportId,
    date: payload.date,
    start_time: payload.startTime,
    end_time: payload.endTime,
    is_permanent: payload.isPermanent ?? false,
    selected_days: payload.selectedDays ?? [],
  });
}

export async function releaseVenueSlot(
  accessToken: string,
  payload: {
    sportId: number;
    date: string;
    startTime: string;
    endTime: string;
    isPermanent?: boolean;
    selectedDays?: number[];
  },
) {
  return postJson<{ success: boolean }>("/api/release_slot/", accessToken, {
    sport_id: payload.sportId,
    date: payload.date,
    start_time: payload.startTime,
    end_time: payload.endTime,
    is_permanent: payload.isPermanent ?? false,
    selected_days: payload.selectedDays ?? [],
  });
}

export async function createBrowserBooking(
  accessToken: string,
  payload: CreateBrowserBookingPayload,
) {
  const isPermanent = payload.bookingType === "Permanent";
  const recurringDays = (payload.selectedDays ?? []).filter((day) => Number.isInteger(day));
  const body: Record<string, unknown> = {
    complex_id: payload.complexId,
    game_id: payload.gameId,
    booking_date: payload.bookingDate,
    payment_method: payload.paymentMethod,
    slots: payload.slots,
  };

  if (isPermanent) {
    const recurringEndDate = new Date(payload.bookingDate);
    recurringEndDate.setDate(recurringEndDate.getDate() + 30);
    body.recurring_type = "weekly";
    body.recurring_days = recurringDays;
    body.recurring_end_date = recurringEndDate.toISOString().slice(0, 10);
  }

  return postJson<{ id?: number; bookings?: Array<Record<string, unknown>>; message?: string }>(
    "/api/bookings/",
    accessToken,
    body,
  );
}

function buildGetHeaders(accessToken: string) {
  return buildHeaders(accessToken, false);
}

export function normalizeBookingStatus(value: unknown) {
  if (value === undefined || value === null) {
    return "unknown";
  }

  const status =
    typeof value === "object"
      ? Object.values(value as Record<string, unknown>).find((item) => typeof item === "string")
      : value;

  return String(status || "unknown")
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, "-")
    .replace(/-+/g, "-");
}

function asNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function formatTimeLabel(value?: string | null) {
  if (!value) {
    return "";
  }

  if (/(AM|PM)$/i.test(value)) {
    return value;
  }

  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) {
    return value;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")} ${period}`;
}

function resolveRecordId(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (value && typeof value === "object") {
    const nested = asNumber((value as Record<string, unknown>).id);
    return nested;
  }

  return null;
}

export function mapBookingHistoryItem(record: BookingApiRecord): BookingHistoryItem {
  const rawStatus = record.status ?? record.booking_status ?? record.state ?? record.status_display;
  const status = normalizeBookingStatus(rawStatus);
  const startTime = record.start_time ?? "";
  const endTime = record.end_time ?? "";
  const bookingDate = record.booking_date ?? record.date ?? record.formatted_date ?? "";
  const date = record.date ?? record.formatted_date ?? record.booking_date ?? "N/A";
  const price = asNumber(record.price) ?? 0;
  const venueId = asNumber(record.venue_id) ?? resolveRecordId(record.complex_id);
  const sportId = asNumber(record.sport_id) ?? resolveRecordId(record.game_id);
  const venueObject = typeof record.complex_id === "object" && record.complex_id ? record.complex_id : null;
  const sportObject = typeof record.game_id === "object" && record.game_id ? record.game_id : null;

  return {
    id: String(record.id),
    venue: record.venue ?? (venueObject?.name as string | undefined) ?? "Unknown Venue",
    sport: record.sport ?? (sportObject?.name as string | undefined) ?? "Unknown Sport",
    court: record.court ?? "N/A",
    date,
    time: record.time ?? `${formatTimeLabel(startTime)} - ${formatTimeLabel(endTime)}`,
    duration: String(record.duration ?? "N/A"),
    price,
    formattedPrice: record.formatted_price ?? `LKR ${price.toLocaleString("en-LK")}`,
    status,
    image:
      record.image ??
      record.sport_image ??
      ((sportObject?.image as string | undefined) ?? null),
    location: record.location ?? record.venue_address ?? ((venueObject?.address as string | undefined) ?? "No address provided"),
    players: asNumber(record.players) ?? 2,
    qrCode: Boolean(record.qrCode || record.qr_code),
    qrCodeValue: record.qr_code ?? null,
    startTime,
    endTime,
    bookingDate,
    venueId,
    sportId,
    canCancel: Boolean(record.can_cancel),
    isPermanent: Boolean(record.is_permanent || record.permanent_source || record.permanent_source_id),
  };
}

export async function getMyBookings(
  accessToken: string,
  options?: {
    bookingType?: "normal" | "permanent";
    status?: string;
    page?: number;
    pageSize?: number;
  },
) {
  const params = new URLSearchParams();
  params.set("page", String(options?.page ?? 1));
  params.set("page_size", String(options?.pageSize ?? 20));

  if (options?.bookingType) {
    params.set("booking_type", options.bookingType);
  }

  if (options?.status && options.status !== "all") {
    params.set("status", options.status);
  }

  const response = await fetch(`${getSportynixApiBaseUrl()}/api/my-bookings/?${params.toString()}`, {
    method: "GET",
    headers: buildGetHeaders(accessToken),
    cache: "no-store",
  });

  const payload = await readResponseBody(response);
  if (!response.ok) {
    throw new Error(getErrorMessage(payload, `Request failed (${response.status})`));
  }

  return payload as BookingHistoryResponse | BookingApiRecord[];
}

export async function getBookingQrCode(accessToken: string, bookingId: string | number) {
  const response = await fetch(`${getSportynixApiBaseUrl()}/api/my-bookings/${bookingId}/qr_code/`, {
    method: "GET",
    headers: buildGetHeaders(accessToken),
    cache: "no-store",
  });

  const payload = await readResponseBody(response);
  if (!response.ok) {
    throw new Error(getErrorMessage(payload, `Request failed (${response.status})`));
  }

  return payload as BookingQrResponse;
}

export async function getPermanentBookings(accessToken: string, sportId: number) {
  const response = await fetch(
    `${getSportynixApiBaseUrl()}/api/permanent-bookings/?sport_id=${sportId}`,
    {
      method: "GET",
      headers: buildHeaders(accessToken, false),
      cache: "no-store",
    },
  );

  const payload = await readResponseBody(response);
  if (!response.ok) {
    throw new Error(getErrorMessage(payload, `Request failed (${response.status})`));
  }

  return payload as Array<Record<string, unknown>>;
}

export async function getPermanentAvailability(
  accessToken: string,
  sportId: number,
  selectedDays: number[],
) {
  return postJson<{
    availability?: Record<string, {
      available: boolean;
      days_remaining: number;
      booked_count: number;
      first_available_date: string | null;
      is_held: boolean;
      total_days_checked: number;
      max_courts: number;
      total_occupied_by_others: number;
    }>;
    slots?: SlotAvailabilityItem[];
  }>(`/api/sports/${sportId}/permanent_availability/`, accessToken, {
    selected_days: selectedDays,
  });
}
