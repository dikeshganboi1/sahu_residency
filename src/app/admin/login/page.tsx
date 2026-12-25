import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: `Owner Login | ${siteConfig.name}`,
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <AdminLoginForm />
    </div>
  );
}
