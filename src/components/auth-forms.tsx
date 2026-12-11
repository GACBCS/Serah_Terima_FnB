"use client";

import { useActionState } from "react";
import { changePassword, login, setupAdmin } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";

export function LoginForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <p className="alert-error">{state.error}</p>}
      <div>
        <label className="label" htmlFor="username">{t.login.username}</label>
        <input id="username" name="username" className="input" autoCapitalize="none" autoComplete="username" required />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.login.password}</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "..." : t.login.submit}
      </button>
    </form>
  );
}

export function SetupForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(setupAdmin, null);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <p className="alert-error">{state.error}</p>}
      <div>
        <label className="label" htmlFor="name">{t.common.name}</label>
        <input id="name" name="name" className="input" defaultValue="Dept GA" required />
      </div>
      <div>
        <label className="label" htmlFor="username">{t.login.username}</label>
        <input id="username" name="username" className="input" autoCapitalize="none" pattern="[a-zA-Z0-9._\-]{3,}" defaultValue="admin" required />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.login.password}</label>
        <input id="password" name="password" type="password" minLength={6} className="input" autoComplete="new-password" required />
      </div>
      <button className="btn btn-primary w-full" disabled={pending}>
        {t.setup.submit}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-4">
      {state?.error && <p className="alert-error">{state.error}</p>}
      {state?.success && <p className="alert-success">{state.success}</p>}
      <div>
        <label className="label" htmlFor="current">{t.account.currentPassword}</label>
        <input id="current" name="current" type="password" className="input" autoComplete="current-password" required />
      </div>
      <div>
        <label className="label" htmlFor="next">{t.account.newPassword}</label>
        <input id="next" name="next" type="password" minLength={6} className="input" autoComplete="new-password" required />
      </div>
      <button className="btn btn-primary" disabled={pending}>
        {pending ? t.common.saving : t.account.changePassword}
      </button>
    </form>
  );
}
