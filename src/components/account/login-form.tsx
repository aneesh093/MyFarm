"use client";

import { useActionState } from "react";
import { sendCode, verifyCode, type LoginState } from "@/app/login/actions";
import { buttonClass, hintClass, inputClass, labelClass } from "@/components/ui";
import { FormError, Notice } from "@/components/admin/form-message";

export function CustomerLoginForm({ next }: { next: string }) {
  // One form state for both steps: send the code, then check it.
  const [state, action, pending] = useActionState(async (prev: LoginState, fd: FormData): Promise<LoginState> => {
    const intent = fd.get("intent");
    if (intent === "restart") return { step: "phone", phone: prev.phone };
    return intent === "send" ? sendCode(prev, fd) : verifyCode(prev, fd);
  }, { step: "phone" });
  const sending = pending && state.step === "phone";
  const verifying = pending && state.step === "code";

  if (state.step === "phone") {
    return (
      <form action={action} className="space-y-4">
        <input type="hidden" name="intent" value="send" />
        <div>
          <label htmlFor="phone" className={labelClass}>Mobile number</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 mt-0.5 -translate-y-1/2 text-stone-500">+91</span>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              required
              autoFocus
              defaultValue={state.phone}
              placeholder="98765 43210"
              className={`${inputClass} pl-12`}
            />
          </div>
          <p className={hintClass}>We&apos;ll text you a 6-digit code. No password needed.</p>
        </div>
        <FormError error={state.error} />
        <button type="submit" disabled={sending} className={`${buttonClass} w-full`}>
          {sending ? "Sending code…" : "Send code"}
        </button>
      </form>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Notice text={state.message} />
      <div>
        <label htmlFor="code" className={labelClass}>Enter the code</label>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          autoFocus
          placeholder="123456"
          className={`${inputClass} text-center text-2xl tracking-[0.5em]`}
        />
      </div>
      <FormError error={state.error} />
      <button type="submit" name="intent" value="verify" disabled={verifying} className={`${buttonClass} w-full`}>
        {verifying ? "Checking…" : "Verify and continue"}
      </button>
      <button
        type="submit"
        name="intent"
        value="restart"
        formNoValidate
        className="w-full text-sm text-stone-500 hover:text-leaf-800"
      >
        Use a different number or resend the code
      </button>
    </form>
  );
}
