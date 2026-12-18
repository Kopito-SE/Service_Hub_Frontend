import { request } from "./client";

const list = (data) => (Array.isArray(data) ? data : data?.results ?? []);

// ---- Auth -----------------------------------------------------------------
export const auth = {
  register: (body) => request("/api/v1/auth/register/", { method: "POST", body, auth: false }),
  verifyEmail: (body) => request("/api/v1/auth/verify-email/", { method: "POST", body, auth: false }),
  resendVerification: (email) =>
    request("/api/v1/auth/resend-verification/", { method: "POST", body: { email }, auth: false }),
  login: (body) => request("/api/v1/auth/login/", { method: "POST", body, auth: false }),
  logout: (refresh) => request("/api/v1/auth/logout/", { method: "POST", body: { refresh } }),
  resetRequest: (email) =>
    request("/api/v1/auth/password-reset/request/", { method: "POST", body: { email }, auth: false }),
  resetResend: (email) =>
    request("/api/v1/auth/password-reset/resend/", { method: "POST", body: { email }, auth: false }),
  resetConfirm: (body) =>
    request("/api/v1/auth/password-reset/confirm/", { method: "POST", body, auth: false }),
  changeRequest: (current_password) =>
    request("/api/v1/auth/password-change/request/", { method: "POST", body: { current_password } }),
  changeResend: () => request("/api/v1/auth/password-change/resend/", { method: "POST", body: {} }),
  changeConfirm: (body) => request("/api/v1/auth/password-change/confirm/", { method: "POST", body }),
};

// ---- Public catalogue -----------------------------------------------------
const cache = new Map();
function memo(key, fn) {
  if (!cache.has(key)) {
    cache.set(
      key,
      fn().catch((err) => {
        cache.delete(key);
        throw err;
      })
    );
  }
  return cache.get(key);
}

export const catalog = {
  businesses: ({ page, page_size, category, search } = {}) =>
    request("/api/v1/businesses/public/", { auth: false, query: { page, page_size, category, search } }),
  business: (id) => memo(`b:${id}`, () => request(`/api/v1/businesses/public/${id}/`, { auth: false })),
  services: (businessId) =>
    memo(`s:${businessId}`, () =>
      request(`/api/v1/services/${businessId}/`, { auth: false }).then(list)
    ),
};

// ---- Checkout -------------------------------------------------------------
export const checkout = {
  guest: (body) => request("/api/v1/checkout/guest/", { method: "POST", body, auth: false }),
  create: (body) => request("/api/v1/checkout/", { method: "POST", body }),
  // A guest checkout is authorised by its token alone. If a login token were
  // sent as well (someone signed in on another tab), the backend would see two
  // identities and refuse, so send only the guest token in that case.
  pay: (checkoutId, phone_number, guestToken) =>
    request(`/api/v1/checkout/${checkoutId}/pay/`, {
      method: "POST",
      body: { phone_number },
      auth: !guestToken,
      headers: guestToken ? { "X-Guest-Checkout-Token": guestToken } : {},
    }),
};

// ---- Bookings & payments (signed in) ---------------------------------------
export const bookings = {
  list: () => request("/api/bookings/").then(list),
  get: (id) => request(`/api/bookings/${id}/`),
  cancel: (id) => request(`/api/bookings/${id}/cancel/`, { method: "POST", body: {} }),
};

export const payments = {
  summary: (bookingId) => request("/api/payment/booking-summary/", { query: { booking_id: bookingId } }),
  initiateMpesa: (body) => request("/api/payment/mpesa/initiate/", { method: "POST", body }),
  mpesaStatus: (id) => request(`/api/payment/${id}/mpesa/status/`, { method: "POST", body: {} }),
};

// ---- Notifications ---------------------------------------------------------
export const notifications = {
  list: () => request("/api/notification/").then(list),
  markRead: (id) => request(`/api/notification/${id}/read/`, { method: "POST", body: {} }),
};

// ---- Staff availability (business owners) -----------------------------------
export const availability = {
  hours: () => request("/api/working-hours/").then(list),
  createHours: (body) => request("/api/working-hours/", { method: "POST", body }),
  updateHours: (id, body) => request(`/api/working-hours/${id}/`, { method: "PATCH", body }),
  deleteHours: (id) => request(`/api/working-hours/${id}/`, { method: "DELETE" }),
  timeOff: () => request("/api/time-off/").then(list),
  createTimeOff: (body) => request("/api/time-off/", { method: "POST", body }),
  deleteTimeOff: (id) => request(`/api/time-off/${id}/`, { method: "DELETE" }),
};
