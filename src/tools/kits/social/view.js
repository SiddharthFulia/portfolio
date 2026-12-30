// Drawings for the answers of the kits here. The kits must load without a
// browser, so what is in views.jsx is fetched when it is first shown.
import { Suspense, createElement as h, lazy } from "react";

const make = (name) => {
  const View = lazy(() => import("./views.jsx").then((m) => ({ default: m[name] })));
  return (props) => h(Suspense, { fallback: null }, h(View, props));
};
export const Gauges = make("Gauges");
export const Thread = make("Thread");
export const Tags = make("Tags");
export const Caption = make("Caption");
export const Bio = make("Bio");
export const Address = make("Address");
export const Chat = make("Chat");
export const Rules = make("Rules");
export const Shares = make("Shares");
export const Timeline = make("Timeline");
export const Winners = make("Winners");
export const Funnel = make("Funnel");
export { h };
