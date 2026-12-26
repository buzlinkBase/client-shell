import type { NextRequest } from "next/server";
import { forwardToPatrol } from "@/server/patrol-api";

const handle = async (
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) => forwardToPatrol(request, (await params).path);

export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
};
