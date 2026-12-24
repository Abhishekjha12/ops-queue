import { connection } from "next/server";

import { errorResponse, jsonResponse, unexpectedErrorResponse } from "@/lib/api/responses";
import { getRequests, insertRequest } from "@/lib/db";
import { validateCreateRequestInput } from "@/lib/validation/request";

export async function GET(): Promise<Response> {
  await connection();

  try {
    return jsonResponse(getRequests());
  } catch (error) {
    return unexpectedErrorResponse(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return errorResponse(
      400,
      "INVALID_JSON",
      "Request body must be valid JSON.",
    );
  }

  const validation = validateCreateRequestInput(payload);
  if (!validation.valid) {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
      validation.errors,
    );
  }

  try {
    const created = insertRequest({
      id: crypto.randomUUID(),
      ...validation.data,
      createdAt: new Date().toISOString(),
    });
    return jsonResponse(created, 201);
  } catch (error) {
    return unexpectedErrorResponse(error);
  }
}
