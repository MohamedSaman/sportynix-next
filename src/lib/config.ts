/**
 * App Configuration
 * Centralized API and WebSocket URLs from environment variables
 */

export const baseUrl =
  process.env.NEXT_PUBLIC_API_URL || "https://api.sportynix.com";

export const wsBaseUrl =
  process.env.NEXT_PUBLIC_WS_URL || "wss://api.sportynix.com";

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Sportynix";

// Public app listing URLs
export const APP_PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.sportynix.app";

export default baseUrl;
