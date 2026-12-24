const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

interface ApiErrorDetail {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE_HEADERS });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
): Response {
  const error: ApiErrorDetail = { code, message };
  if (fields) {
    error.fields = fields;
  }

  return jsonResponse({ error }, status);
}

export function unexpectedErrorResponse(error: unknown): Response {
  console.error("Unexpected API error:", error);
  return errorResponse(
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected server error occurred.",
  );
}
