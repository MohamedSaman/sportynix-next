import type { Metadata } from "next";
import { redirect } from "next/navigation";
import VerifyEmailResult, { type VerifyStatus } from "./VerifyEmailResult";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Confirm your Sportynix email address.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
  alternates: { canonical: undefined },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function isValidStatus(value: string | undefined): value is VerifyStatus {
  return (
    value === "verified" ||
    value === "invalid" ||
    value === "unreachable" ||
    value === "missing"
  );
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const status = firstParam(params.status);

  if (isValidStatus(status)) {
    return <VerifyEmailResult status={status} />;
  }

  const token = firstParam(params.token);
  if (!token || token.length > 2048) {
    redirect("/verify-email?status=missing");
  }

  const backendBaseUrl =
    process.env.SPORTYNIX_API_URL?.replace(/\/$/, "") ??
    "https://api.sportynix.com";

  let nextStatus: VerifyStatus;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    let response: Response;
    try {
      response = await fetch(
        `${backendBaseUrl}/api/auth/email/verify-token/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ token }),
          cache: "no-store",
          signal: controller.signal,
          redirect: "manual",
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    // Only a clear refusal means a bad link; a busy or broken server does not
    nextStatus = response.ok ? "verified" : response.status === 400 ? "invalid" : "unreachable";
  } catch {
    nextStatus = "unreachable";
  }

  redirect(`/verify-email?status=${nextStatus}`);
}
