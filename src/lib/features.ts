// Feature switches, set in .env.local.
// Customer sign-in with mobile OTP is off until an SMS provider is set up.
// To switch it on: add NEXT_PUBLIC_CUSTOMER_LOGIN=on to .env.local and turn on "sms" in supabase/config.jsonc.
export const customerLoginEnabled = process.env.NEXT_PUBLIC_CUSTOMER_LOGIN === "on";
