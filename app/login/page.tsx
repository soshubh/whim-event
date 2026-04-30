import { redirect } from "next/navigation";
import { sendOtp, verifyOtp } from "@/app/login/actions";
import { createClient } from "@/lib/supabase/server";

type LoginPageProps = {
  searchParams: Promise<{
    email?: string;
    error?: string;
    next?: string;
    sent?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect(params.next || "/");
  }

  const email = params.email || "";
  const next = params.next || "/";
  const isOtpStep = params.sent === "1";

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="brand auth-brand">
          <span className="brand-mark">EH</span>
          <div>
            <strong>EventHook</strong>
            <p>OTP login only</p>
          </div>
        </div>

        <div className="auth-copy">
          <p className="eyebrow">Secure access</p>
          <h1>{isOtpStep ? "Enter your email OTP" : "Sign in to your event workspace"}</h1>
          <p>
            {isOtpStep
              ? "Use the one-time code from your login email."
              : "Enter your email and we will send a one-time login code."}
          </p>
        </div>

        {params.error ? <p className="auth-error">{params.error}</p> : null}

        {!isOtpStep ? (
          <form className="auth-form" action={sendOtp}>
            <input type="hidden" name="next" value={next} />
            <label className="field">
              <span>Email</span>
              <input name="email" type="email" defaultValue={email} placeholder="you@example.com" required />
            </label>
            <button className="button button-primary" type="submit">
              Send OTP
            </button>
            <p className="auth-hint">
              If you already requested one, wait for the resend cooldown and then try again.
            </p>
          </form>
        ) : (
          <form className="auth-form" action={verifyOtp}>
            <input type="hidden" name="next" value={next} />
            <label className="field">
              <span>Email</span>
              <input name="email" type="email" defaultValue={email} required />
            </label>
            <label className="field">
              <span>OTP code</span>
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={8}
                name="token"
                placeholder="123456"
                required
              />
            </label>
            <button className="button button-primary" type="submit">
              Verify and continue
            </button>
            <p className="auth-hint">
              If your email shows a login link instead of a code, open the link to continue.
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
