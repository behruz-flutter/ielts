"use client";

import { PricingTable } from "@/components/autumn/pricing-table";
import { useCustomer } from "autumn-js/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import CheckoutDialog from "@/components/autumn/checkout-dialog";
import Image from "next/image";

export default function PricingPageContent() {
  const [userCount, setUserCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const { customer, isLoading: customerLoading, checkout } = useCustomer();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    fetch('/api/users/count')
      .then(res => res.json())
      .then(data => {
        setUserCount(data.count || 0);
        setLoading(false);
      })
      .catch(() => {
        setUserCount(0);
        setLoading(false);
      });
  }, []);

  // Get current unit balance
  const currentBalance = customer?.features?.units?.balance ?? 0;
  const includedUsage = customer?.features?.units?.included_usage ?? 0;
  const usage = customer?.features?.units?.usage ?? 0;

  const handlePurchase = async (productId: string) => {
    if (!session?.user) {
      if (!isPending) {
        router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      }
      return;
    }

    const res = await checkout({
      productId,
      dialog: CheckoutDialog,
      openInNewTab: true,
      successUrl: (() => {
        if (typeof window === "undefined") return undefined;
        const token = localStorage.getItem("bearer_token");
        const u = new URL(window.location.href);
        if (token) u.searchParams.set("token", token);
        return u.toString();
      })(),
      cancelUrl: (() => {
        if (typeof window === "undefined") return undefined;
        const token = localStorage.getItem("bearer_token");
        const u = new URL(window.location.href);
        if (token) u.searchParams.set("token", token);
        return u.toString();
      })(),
    } as any);

    const url = (res as any)?.data?.url;
    if (url) {
      const isInIframe = typeof window !== "undefined" && window.self !== window.top;
      if (isInIframe) {
        window.parent?.postMessage({ type: "OPEN_EXTERNAL_URL", data: { url } }, "*");
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    }
  };

  const handleManageBilling = async () => {
    if (!session?.user) return;
    
    const token = typeof window !== "undefined" ? localStorage.getItem("bearer_token") : null;
    try {
      const res = await fetch("/api/billing-portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          returnUrl: (() => {
            if (typeof window === "undefined") return undefined;
            const t = localStorage.getItem("bearer_token");
            const u = new URL(window.location.href);
            if (t) u.searchParams.set("token", t);
            return u.toString();
          })(),
        }),
      });
      const data = await res.json();
      const url = data?.url;
      if (url) {
        const isInIframe = typeof window !== "undefined" && window.self !== window.top;
        if (isInIframe) {
          window.parent?.postMessage({ type: "OPEN_EXTERNAL_URL", data: { url } }, "*");
        } else {
          window.open(url, "_blank", "noopener,noreferrer");
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
      {/* Balance Display Banner */}
      {!customerLoading && customer && (
        <div className="mb-8 max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-[#6B46C1] to-[#8B5CF6] rounded-2xl p-6 text-white shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-1">Your Current Balance</h3>
                <p className="text-sm text-white/80">Units available for taking tests</p>
              </div>
              <div className="text-right">
                <div className="text-5xl font-bold flex items-center justify-end gap-1">
                  {currentBalance}
                  <Image 
                    src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                    alt="B"
                    width={48}
                    height={48}
                    className="inline-block"
                  />
                </div>
                <div className="text-sm text-white/80 mt-1">
                  {usage} used / {includedUsage} total
                </div>
              </div>
            </div>
            {currentBalance === 0 && (
              <div className="mt-4 pt-4 border-t border-white/20">
                <p className="text-sm text-white/90">
                  ⚠️ You have no balance left. Purchase a package below to continue taking tests.
                </p>
              </div>
            )}
            {currentBalance > 0 && currentBalance <= 3 && (
              <div className="mt-4 pt-4 border-t border-white/20">
                <p className="text-sm text-white/90">
                  ⚡ Low balance! Consider purchasing more units to continue your preparation.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-[var(--text-primary)] mb-4">
          Choose Your Plan
        </h1>
        <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
          Purchase balance to access IELTS practice tests. Each test type costs a different amount of balance.
        </p>
        {/* Trust Badge */}
        <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white border border-[var(--border-gray)] px-6 py-3 shadow-sm">
          <svg className="h-5 w-5 text-[var(--success-green)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-sm font-medium text-[var(--text-primary)]">
            Trusted by <span className="text-[#E60012] font-bold">{loading ? '...' : `${userCount.toLocaleString()}+`}</span> users
          </span>
        </div>
      </div>

      {/* Unit Cost Explanation */}
      <div className="mb-12 max-w-4xl mx-auto">
        <div className="bg-gradient-to-br from-[#6B46C1] to-[#8B5CF6] rounded-2xl p-8 text-white shadow-xl">
          <h2 className="text-3xl font-bold mb-6 text-center">How Balance Works</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center">
              <div className="text-4xl font-bold mb-2 flex items-center justify-center gap-1">
                2
                <Image 
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                  alt="B"
                  width={36}
                  height={36}
                  className="inline-block"
                />
              </div>
              <div className="text-sm opacity-90">Listening</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center">
              <div className="text-4xl font-bold mb-2 flex items-center justify-center gap-1">
                2
                <Image 
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                  alt="B"
                  width={36}
                  height={36}
                  className="inline-block"
                />
              </div>
              <div className="text-sm opacity-90">Reading</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center">
              <div className="text-4xl font-bold mb-2 flex items-center justify-center gap-1">
                4
                <Image 
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                  alt="B"
                  width={36}
                  height={36}
                  className="inline-block"
                />
              </div>
              <div className="text-sm opacity-90">Writing</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center">
              <div className="text-4xl font-bold mb-2 flex items-center justify-center gap-1">
                4
                <Image 
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                  alt="B"
                  width={36}
                  height={36}
                  className="inline-block"
                />
              </div>
              <div className="text-sm opacity-90">Speaking</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center border-2 border-white/30">
              <div className="text-4xl font-bold mb-2 flex items-center justify-center gap-1">
                10
                <Image 
                  src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                  alt="B"
                  width={36}
                  height={36}
                  className="inline-block"
                />
              </div>
              <div className="text-sm opacity-90">Full Test</div>
            </div>
          </div>
          <p className="text-center mt-6 text-white/90 text-sm">
            💡 Purchase balance packages below to start taking tests. Balance is deducted when you enter each test.
          </p>
        </div>
      </div>

      {/* Custom Pricing Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto mb-16">
        {/* Free Trial */}
        <div className="border rounded-lg shadow-sm p-6 bg-white">
          <h2 className="text-2xl font-semibold mb-2">Free Trial</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4 h-12">
            Get a 7B bonus when you sign up for the first time.
          </p>
          <div className="border-y py-4 mb-6 bg-secondary/40">
            <div className="text-xl font-semibold">Free</div>
            <div className="text-sm text-[var(--text-secondary)] flex items-center gap-1">
              7
              <Image 
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                alt="B"
                width={16}
                height={16}
                className="inline-block"
              />
              {" "}IELTS test units
            </div>
          </div>
          <Button
            variant="secondary"
            className="w-full"
            onClick={handleManageBilling}
            disabled={customerLoading || !customer}
          >
            {customerLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Manage billing"}
          </Button>
        </div>

        {/* One Shot */}
        <div className="border rounded-lg shadow-sm p-6 bg-white">
          <h2 className="text-2xl font-semibold mb-2">One Shot</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4 h-12">
            Get your approximate score with one full exam or several single-section tests.
          </p>
          <div className="border-y py-4 mb-6 bg-secondary/40">
            <div className="text-xl font-semibold">20,000 sums</div>
            <div className="text-sm text-[var(--text-secondary)] flex items-center gap-1">
              per 10
              <Image 
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                alt="B"
                width={16}
                height={16}
                className="inline-block"
              />
              {" "}IELTS test units
            </div>
          </div>
          <Button
            className="w-full"
            onClick={() => handlePurchase("one-shot")}
            disabled={customerLoading}
          >
            {customerLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Purchase"}
          </Button>
        </div>

        {/* Quick Preparation */}
        <div className="border rounded-lg shadow-sm p-6 bg-white">
          <h2 className="text-2xl font-semibold mb-2">Quick Preparation</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4 h-12">
            Enough for 4 full exams or dozens of single-section tests.
          </p>
          <div className="border-y py-4 mb-6 bg-secondary/40">
            <div className="text-xl font-semibold">60,000 sums</div>
            <div className="text-sm text-[var(--text-secondary)] flex items-center gap-1">
              per 40
              <Image 
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                alt="B"
                width={16}
                height={16}
                className="inline-block"
              />
              {" "}IELTS test units
            </div>
          </div>
          <Button
            className="w-full"
            onClick={() => handlePurchase("quick-prep")}
            disabled={customerLoading}
          >
            {customerLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Purchase"}
          </Button>
        </div>

        {/* Full Practice */}
        <div className="border rounded-lg shadow-sm p-6 bg-white">
          <h2 className="text-2xl font-semibold mb-2">Full Practice</h2>
          <p className="text-sm text-[var(--text-secondary)] mb-4 h-12">
            Don't worry about units anymore. Take all the practice you need.
          </p>
          <div className="border-y py-4 mb-6 bg-secondary/40">
            <div className="text-xl font-semibold">120,000 sums</div>
            <div className="text-sm text-[var(--text-secondary)] flex items-center gap-1">
              per 100
              <Image 
                src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/document-uploads/Boise_State__B__logo.svg-1759922307529.png"
                alt="B"
                width={16}
                height={16}
                className="inline-block"
              />
              {" "}IELTS test units
            </div>
          </div>
          <Button
            className="w-full"
            onClick={() => handlePurchase("full-practice")}
            disabled={customerLoading}
          >
            {customerLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Purchase"}
          </Button>
        </div>
      </div>

      {/* Features Comparison */}
      <div className="mt-16 max-w-4xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-[var(--text-primary)] mb-8">
          What You Get
        </h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex items-start gap-3 bg-white p-6 rounded-xl border border-[var(--border-gray)]">
            <div className="text-[var(--success-green)] text-xl">✓</div>
            <div>
              <h4 className="font-semibold text-[var(--text-primary)] mb-1">Instant Results</h4>
              <p className="text-sm text-[var(--text-secondary)]">Get your band scores within 60 seconds of completing your test</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white p-6 rounded-xl border border-[var(--border-gray)]">
            <div className="text-[var(--success-green)] text-xl">✓</div>
            <div>
              <h4 className="font-semibold text-[var(--text-primary)] mb-1">Detailed Feedback</h4>
              <p className="text-sm text-[var(--text-secondary)]">Comprehensive reports on your performance across all sections</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white p-6 rounded-xl border border-[var(--border-gray)]">
            <div className="text-[var(--success-green)] text-xl">✓</div>
            <div>
              <h4 className="font-semibold text-[var(--text-primary)] mb-1">Real IELTS Format</h4>
              <p className="text-sm text-[var(--text-secondary)]">Tests designed to match actual IELTS exam patterns and difficulty</p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white p-6 rounded-xl border border-[var(--border-gray)]">
            <div className="text-[var(--success-green)] text-xl">✓</div>
            <div>
              <h4 className="font-semibold text-[var(--text-primary)] mb-1">Flexible Balance System</h4>
              <p className="text-sm text-[var(--text-secondary)]">Pay only for the tests you need - no recurring subscriptions</p>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="mt-16 max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-[var(--text-primary)] mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          <details className="bg-white p-6 rounded-xl border border-[var(--border-gray)] group">
            <summary className="font-semibold text-[var(--text-primary)] cursor-pointer list-none flex items-center justify-between">
              <span>How does balance work?</span>
              <span className="text-[var(--text-secondary)] group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-4 text-[var(--text-secondary)]">
              Each test type costs a specific amount of balance: Listening (2B), Reading (2B), Writing (4B), Speaking (4B), or Full Test (10B for all sections). Purchase balance packages and use them whenever you want to take a test.
            </p>
          </details>
          <details className="bg-white p-6 rounded-xl border border-[var(--border-gray)] group">
            <summary className="font-semibold text-[var(--text-primary)] cursor-pointer list-none flex items-center justify-between">
              <span>Does balance expire?</span>
              <span className="text-[var(--text-secondary)] group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-4 text-[var(--text-secondary)]">
              Free plan balance resets monthly (7B per month). Purchased balance never expires - use it whenever you're ready to practice.
            </p>
          </details>
          <details className="bg-white p-6 rounded-xl border border-[var(--border-gray)] group">
            <summary className="font-semibold text-[var(--text-primary)] cursor-pointer list-none flex items-center justify-between">
              <span>Which package should I choose?</span>
              <span className="text-[var(--text-secondary)] group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-4 text-[var(--text-secondary)]">
              Start with the Free Plan (7B/month) to try it out. For focused practice, choose One Shot (10B). For comprehensive preparation, Quick Preparation (40B) or Full Practice (100B) give you more value per unit.
            </p>
          </details>
          <details className="bg-white p-6 rounded-xl border border-[var(--border-gray)] group">
            <summary className="font-semibold text-[var(--text-primary)] cursor-pointer list-none flex items-center justify-between">
              <span>How accurate are the band scores?</span>
              <span className="text-[var(--text-secondary)] group-open:rotate-45 transition-transform">+</span>
            </summary>
            <p className="mt-4 text-[var(--text-secondary)]">
              Our scoring algorithm is calibrated to closely match official IELTS band scores. While practice test scores are indicative, they provide excellent preparation for the real exam.
            </p>
          </details>
        </div>
      </div>
    </>
  );
}