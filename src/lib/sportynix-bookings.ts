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
  paymentMethod: string;
  slots: BookingSlotPayload[];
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
  },
) {
  return postJson<{ success: boolean }>("/api/hold_slot/", accessToken, {
    sport_id: payload.sportId,
    date: payload.date,
    start_time: payload.startTime,
    end_time: payload.endTime,
  });
}

export async function releaseVenueSlot(
  accessToken: string,
  payload: {
    sportId: number;
    date: string;
    startTime: string;
    endTime: string;
  },
) {
  return postJson<{ success: boolean }>("/api/release_slot/", accessToken, {
    sport_id: payload.sportId,
    date: payload.date,
    start_time: payload.startTime,
    end_time: payload.endTime,
  });
}

export async function createBrowserBooking(
  accessToken: string,
  payload: CreateBrowserBookingPayload,
) {
  return postJson<{ id?: number; bookings?: Array<Record<string, unknown>>; message?: string }>(
    "/api/bookings/",
    accessToken,
    {
      complex_id: payload.complexId,
      game_id: payload.gameId,
      booking_date: payload.bookingDate,
      payment_method: payload.paymentMethod,
      slots: payload.slots,
    },
  );
}
