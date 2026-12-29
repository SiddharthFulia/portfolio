// A sentence under a field or a result: what is wrong, or what to know.
import { CircleAlert, Info } from "lucide-react";

export default function Note({ children, kind = "info", className = "" }) {
  if (!children) return null;
  const Icon = kind === "error" ? CircleAlert : Info;
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`tl-note ${className}`} data-kind={kind}>
      <Icon size={17} aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** What to tell the visitor about something that was thrown. */
export const saying = (e) => (e?.name === "Problem" || e?.shown ? e.message : "That did not work with this input. If it should have, tell me about it on the contact page.");
