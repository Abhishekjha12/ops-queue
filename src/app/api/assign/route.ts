import { jsonResponse, unexpectedErrorResponse } from "@/lib/api/responses";
import { runAssignment } from "@/lib/assignment";

export async function POST(): Promise<Response> {
  try {
    return jsonResponse(runAssignment());
  } catch (error) {
    return unexpectedErrorResponse(error);
  }
}
