import type { NextRequest } from "next/server";
import { ApiError } from "@onepunch/client-core/server/api-client";
import { guarded, readJson } from "@onepunch/client-core/server/with-client";
import { signIn } from "@/server/sign-in";

export const POST = (request: NextRequest) =>
  guarded(request, async () => {
    const { email, password, returnUrl } = await readJson<{
      email: string;
      password: string;
      returnUrl: string;
    }>(request);
    if (!email || !password)
      throw new ApiError(400, "Enter your email and password.");
    return signIn(request, { email, password, returnUrl });
  });
