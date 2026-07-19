// import mongoose from "mongoose";

// let authInstance: any = null;

// export const getAuth = async (): Promise<any> => {
//   if (!authInstance) {
//     const { betterAuth } = await import("better-auth");
//     const { mongodbAdapter } = await import("better-auth/adapters/mongodb");

//     const client = mongoose.connection.getClient();
//     const db = client.db();

//     const trustedOrigins = ["http://localhost:3000"];
//     if (process.env.FRONTEND_URL) {
//       trustedOrigins.push(process.env.FRONTEND_URL);
//     }

//     const isProd = process.env.NODE_ENV === "production";

//     authInstance = betterAuth({
//       database: mongodbAdapter(db as any, {
//         client: client as any,
//       }),
//       baseURL: process.env.BETTER_AUTH_URL,
//       trustedOrigins: trustedOrigins,
//       emailAndPassword: {
//         enabled: true,
//       },
//       socialProviders: {
//         google: {
//           clientId: process.env.GOOGLE_CLIENT_ID || "",
//           clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
//         },
//       },
//       account: {
//         storeStateStrategy: "cookie",
//       },
//       advanced: {
//         useSecureCookies: isProd,
//         cookies: isProd ? {
//           session_token: {
//             attributes: {
//               sameSite: "none",
//               secure: true,
//             },
//           },
//         } : undefined,
//       },
//       secret: process.env.BETTER_AUTH_SECRET,
//     });
//   }
//   return authInstance;
// };
import mongoose from "mongoose";

let authInstance: any = null;

export const getAuth = async (): Promise<any> => {
  if (!authInstance) {
    const { betterAuth } = await import("better-auth");
    const { mongodbAdapter } = await import("better-auth/adapters/mongodb");

    const client = mongoose.connection.getClient();
    const db = client.db();

    const trustedOrigins = ["http://localhost:3000"];
    if (process.env.FRONTEND_URL) {
      trustedOrigins.push(process.env.FRONTEND_URL);
    }

    const isProd = process.env.NODE_ENV === "production";

    authInstance = betterAuth({
      database: mongodbAdapter(db as any, {
        client: client as any,
      }),
      baseURL: process.env.BETTER_AUTH_URL,
      trustedOrigins: trustedOrigins,
      emailAndPassword: {
        enabled: true,
      },
      socialProviders: {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID || "",
          clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
        },
      },
      account: {
        storeStateStrategy: "cookie",
      },
      advanced: {
        // 🟢 Render-er proxy trust korar jonno eita dorkar
        trustedProxies: ["x-forwarded-for", "x-real-ip"],

        useSecureCookies: isProd,
        cookies: isProd ? {
          session_token: {
            attributes: {
              sameSite: "none",
              secure: true,
            },
          },
          // 🟢 Google OAuth-er internal state o code_verifier-ke allow korar jonno active kora holo
          state: {
            attributes: {
              sameSite: "none",
              secure: true,
            },
          },
          code_verifier: {
            attributes: {
              sameSite: "none",
              secure: true,
            },
          },
        } : undefined,
      },
      secret: process.env.BETTER_AUTH_SECRET,
    });
  }
  return authInstance;
};