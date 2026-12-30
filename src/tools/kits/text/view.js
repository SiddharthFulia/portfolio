// Drawings for the answers of the kits here. The kits must load without a
// browser, so what is in views.jsx is fetched when it is first shown.
import { Suspense, createElement as h, lazy } from "react";

const make = (name) => {
  const View = lazy(() => import("./views.jsx").then((m) => ({ default: m[name] })));
  return (props) => h(Suspense, { fallback: null }, h(View, props));
};
export const Rhythm = make("Rhythm");
export const Overrun = make("Overrun");
export const Letters = make("Letters");
export const Scale = make("Scale");
export const Marked = make("Marked");
export const Syllables = make("Syllables");
export const Diff = make("Diff");
export const Venn = make("Venn");
export const Styles = make("Styles");
export const Banner = make("Banner");
export const Glitch = make("Glitch");
export const Morse = make("Morse");
export const Dots = make("Dots");
export const Wheel = make("Wheel");
export const Shifts = make("Shifts");
export const Arcs = make("Arcs");
export const Tally = make("Tally");
export const Numerals = make("Numerals");
export const Spelled = make("Spelled");
export const Cheque = make("Cheque");
export const Addresses = make("Addresses");
export const Tiles = make("Tiles");
export const Teams = make("Teams");
export const Santa = make("Santa");
export { h };
