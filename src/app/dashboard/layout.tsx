"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient, useSession } from "@/lib/auth-client";
import { toast } from "sonner";
import { useCustomer } from "autumn-js/react";
import {
  LayoutDashboard,
  Settings,
  LogOut,
  Menu,
  X,
  Crown,
  ShieldCheck,
  Home,
  User,
  CreditCard,
  ChevronRight,
  Loader2
} from "lucide-react";
import Image from "next/image";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending, refetch } = useSession();
  const { customer, isLoading: isLoadingCustomer } = useCustomer();

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login?redirect=" + encodeURIComponent(pathname));
    }
  }, [session, isPending, router, pathname]);

  const handleLogout = async () => {
    const { error } = await authClient.signOut();
    if (error?.code) {
      toast.error(error.code);
    } else {
      localStorage.removeItem("bearer_token");
      refetch();
      router.push("/");
    }
  };

  const handleManageBilling = async () => {
    const token = localStorage.getItem("bearer_token");
    try {
      const res = await fetch("/api/billing-portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          returnUrl: typeof window !== "undefined" ? window.location.href : undefined,
        }),
      });
      const data = await res.json();
      if (data?.url) {
        const isInIframe = typeof window !== "undefined" && window.self !== window.top;
        if (isInIframe) {
          window.parent?.postMessage({ type: "OPEN_EXTERNAL_URL", data: { url: data.url } }, "*");
        } else {
          window.open(data.url, "_blank", "noopener,noreferrer");
        }
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to open billing portal");
    }
  };

  const currentPlan = customer?.products?.[0]?.name || "Free Plan";
  const isPaidPlan = customer?.products?.[0]?.id !== "free" && customer?.products?.length > 0;
  const isAdmin = session?.user?.role === "admin";

  const navigation = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    ...(isAdmin ? [{ name: "Admin Panel", href: "/dashboard/admin", icon: ShieldCheck }] : []),
  ];

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background-light)]">
        <Loader2 className="animate-spin h-8 w-8 text-[var(--brand-primary)]" />
      </div>
    );
  }

  if (!session?.user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background-light)]">
      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-[var(--border-gray)] px-4 py-3 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center">
          <Image 
            src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/image-Photoroom-29-1759433896216.png"
            alt="IELTS LY"
            width={100}
            height={32}
            className="h-8 w-auto"
            priority
          />
        </Link>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-gray-100"
        >
          {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-72 bg-white border-r border-[var(--border-gray)] transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center border-b border-[var(--border-gray)] px-6">
            <Link href="/dashboard" className="flex items-center">
              <Image 
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/image-Photoroom-29-1759433896216.png"
                alt="IELTS LY"
                width={120}
                height={40}
                className="h-10 w-auto"
                priority
              />
            </Link>
          </div>

          {/* User info */}
          <div className="border-b border-[var(--border-gray)] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand-primary)] text-white font-semibold">
                {session.user.name?.[0]?.toUpperCase() || "U"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-black truncate">{session.user.name}</p>
                <p className="text-xs text-[var(--text-secondary)] truncate">{session.user.email}</p>
              </div>
            </div>
            
            {/* Plan badge */}
            {!isLoadingCustomer && (
              <div className="mt-3">
                <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                  isPaidPlan 
                    ? "bg-gradient-to-r from-[var(--brand-primary)] to-purple-600 text-white shadow-sm" 
                    : "bg-gray-100 text-gray-700"
                }`}>
                  {isPaidPlan && <Crown className="h-3.5 w-3.5" />}
                  {currentPlan}
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--brand-primary)] text-white"
                      : "text-[var(--text-secondary)] hover:bg-gray-100 hover:text-black"
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}

            <div className="pt-4 border-t border-[var(--border-gray)] mt-4 space-y-1">
              <Link
                href="/"
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-gray-100 hover:text-black transition-colors"
                onClick={() => setSidebarOpen(false)}
              >
                <Home className="h-5 w-5" />
                Back to Main Site
              </Link>
              
              {isPaidPlan && (
                <button
                  onClick={handleManageBilling}
                  className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-gray-100 hover:text-black transition-colors text-left"
                >
                  <CreditCard className="h-5 w-5" />
                  Manage Billing
                </button>
              )}
              
              {!isPaidPlan && (
                <Link
                  href="/pricing"
                  className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--brand-primary)] hover:bg-purple-50 transition-colors"
                  onClick={() => setSidebarOpen(false)}
                >
                  <Crown className="h-5 w-5" />
                  Upgrade Plan
                  <ChevronRight className="h-4 w-4 ml-auto" />
                </Link>
              )}
            </div>
          </nav>

          {/* Logout */}
          <div className="border-t border-[var(--border-gray)] p-3">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-5 w-5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="lg:pl-72">
        <main className="pt-20 lg:pt-8 px-4 sm:px-6 lg:px-8 pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}