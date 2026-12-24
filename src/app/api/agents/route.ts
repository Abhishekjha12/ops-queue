import { connection } from "next/server";

import { jsonResponse, unexpectedErrorResponse } from "@/lib/api/responses";
import { getAgents } from "@/lib/db";

export async function GET(): Promise<Response> {
  await connection();

  try {
    return jsonResponse(getAgents());
  } catch (error) {
    return unexpectedErrorResponse(error);
  }
}
