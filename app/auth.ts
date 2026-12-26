import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { anonymous } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { revalidatePath, revalidateTag } from "next/cache";
import { USER_CACHE_TAG } from "./api/users/route";

const pool = new Pool({
  connectionString: process.env.SUPABASE_DATABASE_URL,
});

export const auth = betterAuth({
  database: pool,
  baseURL: {
    allowedHosts: [
      "localhost:3000",
      "*.vercel.app",
      "ufo50bingo.com",
      "ufo50.bingo",
      "www.ufo50.bingo",
    ],
  },
  user: {
    additionalFields: {
      username: {
        type: "string",
        required: false,
        input: true,
      },
      color: {
        type: "string",
        required: false,
        input: true,
      },
      pronouns: {
        type: "string",
        required: false,
        input: true,
      },
      isAdmin: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 400, // 400 days, max allowed
    updateAge: 60 * 60 * 24 * 30, // 1 month
    cookieCache: {
      enabled: true,
      maxAge: 7 * 60 * 60 * 24, // 1 week
    },
  },
  socialProviders: {
    discord: {
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      disableDefaultScope: true,
      scope: ["identify"],
      mapProfileToUser: (profile) => ({
        email: `${profile.id}@discord.placeholder.invalid`,
        username: profile.username,
      }),
    },
  },
  advanced: {
    database: {
      generateId: (options) => {
        if (options.model === "user") {
          return false; // Let PostgreSQL serial generate it
        }
        return crypto.randomUUID(); // UUIDs for session, account, verification
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async () => {
          revalidateTag(USER_CACHE_TAG, "max");
        },
      },
      update: {
        after: async (user, context) => {
          // color can be updated whenever a player joins a game, and we don't want
          // that to mess up our caching
          const body: unknown = context?.body;
          const keys =
            body != null && typeof body === "object" ? Object.keys(body) : [];
          if (keys.length > 0 && keys.every((key) => key === "color")) {
            return;
          }
          revalidateTag(USER_CACHE_TAG, "max");
          revalidatePath(`/user/${user.id}`);
        },
      },
    },
  },
  plugins: [
    anonymous({
      generateName: (ctx) => {
        const raw = ctx.headers?.get("x-anonymous-name");
        if (raw == null || raw === "") {
          return "Anonymous";
        }
        try {
          const name = decodeURIComponent(raw).trim();
          return name ?? "Anonymous";
        } catch {
          return "Anonymous";
        }
      },
    }),
    nextCookies(),
  ],
});
