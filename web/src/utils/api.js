import { API_BASE_URL } from "@/utils/config";
//import { getImageUrl } from "./imageHelper";

let authToken = localStorage.getItem("auth_token") || "";

export function setAuthToken(token) {
  authToken = token || "";
  if (authToken) localStorage.setItem("auth_token", authToken);
  else localStorage.removeItem("auth_token");
}

export function getAuthToken() {
  return authToken;
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) throw new Error(data?.message || "Request failed");
  return data;
}

export const api = {
  health: () => request("/health"),
  login: (name, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ name, password }),
    }),
  profile: () => request("/users/profile"),
  updateProfile: (payload) =>
    request("/users/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  changePassword: (oldPassword, newPassword) =>
    request("/users/profile/password", {
      method: "PUT",
      body: JSON.stringify({ oldPassword, newPassword }),
    }),
  users: () => request("/users"),
  createUser: (payload) =>
    request("/users", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateUser: (id, payload) =>
    request(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  uploadProfilePicture: async (file) => {
    const formData = new FormData();
    formData.append("image", file);

    const headers = {};

    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    const res = await fetch(`${API_BASE_URL}/users/profile-picture`, {
      method: "PUT",
      headers,
      body: formData,
    });

    const data = await res.json();
    console.log(data)

    if (!res.ok) {
      throw new Error(data?.message || "Upload failed");
    }

    //return { ...data, profile_picture: getImageUrl(data.profile_picture), };
    return data;
  },
  resetUserPassword: (id) =>
    request(`/users/${id}/reset-password`, {
      method: "POST",
    }),
  deleteUser: (id) =>
    request(`/users/${id}`, {
      method: "DELETE",
    }),
  regions: () => request("/regions"),
  createRegion: (payload) =>
    request("/regions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRegion: (id, payload) =>
    request(`/regions/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteRegion: (id) =>
    request(`/regions/${id}`, {
      method: "DELETE",
    }),
  registeredDevices: () => request("/devices/registered"),
  unregisteredDevices: () => request("/devices/unregistered"),
  initDevice: (device_uid) =>
    request("/devices/init", {
      method: "POST",
      body: JSON.stringify({ device_uid }),
    }),
  registerDevice: (device_uid) =>
    request(`/devices/register/${encodeURIComponent(device_uid)}`, {
      method: "PUT",
    }),
  updateDevice: (id, payload) =>
    request(`/devices/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteDevice: (id) =>
    request(`/devices/${id}`, {
      method: "DELETE",
    }),
  alerts: (query = "") => request(`/alerts${query ? `?${query}` : ""}`),
  createAlert: (payload) =>
    request("/alerts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  readings: (deviceId, from, to) =>
    request(
      `/readings?device_id=${encodeURIComponent(deviceId)}${from ? `&from=${encodeURIComponent(from)}` : ""}${to ? `&to=${encodeURIComponent(to)}` : ""}`,
    ),
  readingsStats: (deviceId, from, to) =>
    request(
      `/readings/stats?device_id=${encodeURIComponent(deviceId)}${from ? `&from=${encodeURIComponent(from)}` : ""}${to ? `&to=${encodeURIComponent(to)}` : ""}`,
    ),
};

