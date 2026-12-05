const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export interface HealthResponse {
  success: true;
  status: "ok";
  uptime: number;
  database: "connected" | "disconnected";
}

interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const response = value as Partial<HealthResponse>;
  return (
    response.success === true &&
    response.status === "ok" &&
    typeof response.uptime === "number" &&
    (response.database === "connected" || response.database === "disconnected")
  );
}

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/health`, {
      headers: { Accept: "application/json" },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("Unable to reach the server.", "NETWORK_ERROR");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      "The server returned an invalid response.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  if (!response.ok) {
    const apiError = payload as Partial<ApiErrorResponse>;
    throw new ApiError(
      apiError.error?.message ?? "The server request failed.",
      apiError.error?.code ?? "REQUEST_FAILED",
      response.status,
    );
  }

  if (!isHealthResponse(payload)) {
    throw new ApiError(
      "The server returned an invalid health response.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  return payload;
}
