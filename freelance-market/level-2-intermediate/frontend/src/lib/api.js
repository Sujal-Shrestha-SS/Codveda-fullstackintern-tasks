const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";


export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}


export async function api(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      credentials: "include", 
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      (data && data.error) || `Request failed (${response.status})`,
      (data && data.details) || []
    );
  }
  return data;
}