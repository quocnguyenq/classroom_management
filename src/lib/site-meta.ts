export const APP_VERSION = "1.0.0";

export function contactInfo() {
  return {
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "",
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
    support: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@aurevia.academy",
  };
}
