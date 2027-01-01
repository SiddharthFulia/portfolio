// Globally-mounted Vault login dialog. Opened by useVault().openLoginModal()
// from anywhere in the app — typically the Workshop dropdown entry.
// On success the centralized vault state flips and every subscriber
// (libraries, count badges, vault-gated pages) refreshes automatically.

import { useEffect, useRef, useState } from "react";
import { Modal, Input } from "antd";
import { LockOutlined, EyeOutlined, EyeInvisibleOutlined } from "@ant-design/icons";
import { useVault } from "../contexts/VaultContext";
import { Button } from "./ui";

/** The sign above every question for the password. */
export const VaultLock = () => (
  <div aria-hidden className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl text-xl ring-1"
    style={{
      background: 'color-mix(in srgb, var(--fuchsia) 14%, transparent)',
      color: 'var(--fuchsia)',
      '--tw-ring-color': 'color-mix(in srgb, var(--fuchsia) 40%, transparent)',
    }}>
    <LockOutlined />
  </div>
);

export default function VaultModal() {
  const { loginModalOpen, closeLoginModal, login } = useVault();
  const [password, setPassword]     = useState("");
  const [showPw, setShowPw]         = useState(false);
  const [err, setErr]               = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setPassword("");
    setErr("");
    setSubmitting(false);
  };
  const close = () => { reset(); closeLoginModal(); };

  // A <dialog> that is open lies above the whole page: then the box stands in it, or nobody could
  // see or press it. Escape closes the box alone, not what is below it. Back closes it with its page.
  const holder = useRef(null), wasOpen = useRef(false), closes = useRef(close);
  closes.current = close;
  if (loginModalOpen && !wasOpen.current) holder.current = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body;
  wasOpen.current = loginModalOpen;
  useEffect(() => {
    if (!loginModalOpen) return undefined;
    const key = (e) => { if (e.key === "Escape") e.preventDefault(); }; // the box hears it itself
    const back = (e) => { e.preventDefault(); e.stopPropagation(); closes.current(); }; // the same on a phone: its Back
    const left = () => closes.current();
    document.addEventListener("keydown", key, true);
    document.addEventListener("cancel", back, true);
    window.addEventListener("popstate", left);
    return () => { document.removeEventListener("keydown", key, true); document.removeEventListener("cancel", back, true); window.removeEventListener("popstate", left); };
  }, [loginModalOpen]);

  const submit = async () => {
    if (!password || submitting) return;
    setErr("");
    setSubmitting(true);
    try {
      await login(password);
      reset();
      closeLoginModal();
    } catch (e) {
      setErr(e.message || "Wrong password");
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={loginModalOpen}
      onCancel={close}
      getContainer={() => holder.current ?? document.body}
      zIndex={2100} // above a question (2000) whose answer waits for the vault
      footer={null}
      centered
      width={420}
      className="[&_.ant-modal-close]:!end-2 [&_.ant-modal-close]:!top-2 [&_.ant-modal-close]:!size-11"
      destroyOnHidden
      mask={{ closable: !submitting }}
    >
      <div className="text-center pt-3 pb-1">
        <VaultLock />
        <h3 className="text-lg font-semibold text-ink-1">Unlock the Vault</h3>
        <p className="mt-1 text-xs text-ink-2">
          For everything that only I may see, change or delete.
        </p>
      </div>

      <div className="mt-5 space-y-3">
        <Input.Password
          autoFocus
          size="large"
          className="min-h-12"
          placeholder="Vault password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onPressEnter={submit}
          iconRender={(visible) => (visible ? <EyeOutlined /> : <EyeInvisibleOutlined />)}
          status={err ? "error" : ""}
          visibilityToggle={{ visible: showPw, onVisibleChange: setShowPw }}
        />
        {err && <p role="alert" className="mo-nudge text-xs text-rose-brand">{err}</p>}
        <Button variant="accent" size="large" block className="!min-h-12 !font-semibold" onClick={submit} disabled={!password} loading={submitting}>
          Unlock
        </Button>
        <p className="text-xs text-ink-3 text-center pt-1">
          It stays open here until you log out.
        </p>
      </div>
    </Modal>
  );
}
