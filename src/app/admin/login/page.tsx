import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedStaffProfile } from "@/lib/services/admin-auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const existingStaff = await getAuthenticatedStaffProfile();
  if (existingStaff) {
    redirect("/admin/dashboard");
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F4F5F2]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
