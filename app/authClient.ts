import { createAuthClient } from "better-auth/react";
import {
  anonymousClient,
  inferAdditionalFields,
} from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    anonymousClient(),
    inferAdditionalFields({
      user: {
        color: { type: "string" },
        pronouns: { type: "string" },
        isAdmin: { type: "boolean", input: false },
      },
    }),
  ],
});
