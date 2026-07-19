import mongoose from "mongoose";

let authInstance: any = null;

export const getAuth = async (): Promise<any> => {
  if (!authInstance) {
    const { betterAuth } = await import("better-auth");
    const { mongodbAdapter } = await import("better-auth/adapters/mongodb");
    
    const client = mongoose.connection.getClient();
    const db = client.db();
    
    authInstance = betterAuth({
      database: mongodbAdapter(db as any, {
        client: client as any,
      }),
      baseURL: process.env.BETTER_AUTH_URL,
      trustedOrigins: ["http://localhost:3000"],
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
        useSecureCookies: false,
      },
      secret: process.env.BETTER_AUTH_SECRET,
    });
  }
  return authInstance;
};
