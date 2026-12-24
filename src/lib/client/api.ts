import type { AssignmentResult } from "../assignment/engine";
import type { CreateRequestInput } from "../validation/request";
import type { Agent, Request } from "../../types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

interface ApiErrorBody {
  error?: {
    code?: unknown;
    message?: unknown;
    fields?: unknown;
  };
}

function extractErrorDetail(payload: unknown, status: number): {
  message: string;
  code: string;
  fields?: Record<string, string>;
} {
  if (typeof payload === "object" && payload !== null) {
    const detail = (payload as ApiErrorBody).error;
    if (detail && typeof detail === "object") {
      const message =
        typeof detail.message === "string" && detail.message.trim().length > 0
          ? detail.message
          : "The request could not be completed.";
      const code =
        typeof detail.code === "string" && detail.code.length > 0
          ? detail.code
          : `HTTP_${status}`;
      let fields: Record<string, string> | undefined;

      if (
        detail.fields &&
        typeof detail.fields === "object" &&
        !Array.isArray(detail.fields)
      ) {
        fields = {};
        for (const [key, value] of Object.entries(
          detail.fields as Record<string, unknown>,
        )) {
          if (typeof value === "string") {
            fields[key] = value;
          }
        }
      }

      return { message, code, fields };
    }
  }

  return {
    message: "The request could not be completed.",
    code: `HTTP_${status}`,
  };
}

async function requestJson<T>(
  url: string,
  init?: { method?: "GET" | "POST"; body?: string },
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: init?.method ?? "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
      },
      body: init?.body,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Check your connection and try again.",
      0,
      "NETWORK_ERROR",
    );
  }

  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new ApiError(
      "The server response could not be read. Please try again.",
      response.status,
      "INVALID_RESPONSE",
    );
  }

  let payload: unknown = undefined;
  if (text.length > 0) {
    try {
      payload = JSON.parse(text);
    } catch {
      if (response.ok) {
        throw new ApiError(
          "The server returned an unexpected response.",
          response.status,
          "INVALID_RESPONSE",
        );
      }
    }
  }

  if (!response.ok) {
    const detail = extractErrorDetail(payload, response.status);
    throw new ApiError(
      detail.message,
      response.status,
      detail.code,
      detail.fields,
    );
  }

  return payload as T;
}

export async function fetchAgents(): Promise<Agent[]> {
  return requestJson<Agent[]>("/api/agents");
}

export async function fetchRequests(): Promise<Request[]> {
  return requestJson<Request[]>("/api/requests");
}

export async function fetchWorkspace(): Promise<{
  agents: Agent[];
  requests: Request[];
}> {
  const [agents, requests] = await Promise.all([
    fetchAgents(),
    fetchRequests(),
  ]);
  return { agents, requests };
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<Request> {
  return requestJson<Request>("/api/requests", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function triggerAssignment(): Promise<AssignmentResult> {
  return requestJson<AssignmentResult>("/api/assign", { method: "POST" });
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
