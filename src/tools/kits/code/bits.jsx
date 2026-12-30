// Numbers to see and change bit by bit: whole ones in every base, and floating
// point ones. The sums are in bases.js.
import { useMemo } from "react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { FORMATS, bitsOf, fitsIn, fromBits, grouped, inBase, isExact, readReal, readWhole, shortest, signed, toBits, unsigned } from "./bases.js";
import "./code.css";

/** Bits as buttons. `kindOf` says which colour one has. */
function Bits({ bits, flip, kindOf, from }) {
  return (
    <div className="cd-bits">
      {Array.from({ length: Math.ceil(bits.length / 8) }, (_, g) => (
        <div key={g}>
          {[...bits.slice(g * 8, g * 8 + 8)].map((b, k) => { const i = g * 8 + k, place = from - i; return <Button key={i} variant="bare" className="cd-bit" data-on={b === "1" || undefined} data-kind={kindOf?.(i)} aria-pressed={b === "1"} aria-label={`Bit ${place}`} title={`Bit ${place}`} onClick={() => flip(i)}>{b}</Button>; })}
          <small aria-hidden>{from - g * 8}</small><small aria-hidden>{from - g * 8 - 7}</small>
        </div>
      ))}
    </div>
  );
}
const Rows = ({ list }) => <ul className="tl-rows">{list.map(([k, v, say]) => <li key={k}><span>{k}</span>{say ? <b className="text-right">{v}</b> : <CopyButton text={v.replaceAll(/ (?=[\dA-F])/g, "")} label={v} variant="subtle" className="cd-row-copy" />}</li>)}</ul>;

// ── Whole numbers ──────────────────────────────────────────────
function Bases({ work }) {
  const { value, base, w: width, own } = work.state, w = Number(width);
  const got = useMemo(() => { try { return { n: readWhole(value, Number(base)) }; } catch (e) { return { error: saying(e) }; } }, [value, base]);
  const n = got.n ?? 0n, inside = fitsIn(n, w), bits = bitsOf(n, w), u = unsigned(n, w);
  const put = (x) => work.set({ value: x.toString(Number(base)) });
  const point = u >= 32n && u <= 0x10ffffn && !(u >= 0xd800n && u < 0xe000n) ? String.fromCodePoint(Number(u)) : null;
  const bytes = inBase(u, 16).padStart(w / 4, "0").toUpperCase().match(/../g);
  return (
    <div className="grid gap-4">
      <div className="tl-panel">
        <Fields fields={[
          { id: "value", label: "Number", type: "text", wide: true, hint: "0x, 0b and 0o in front are understood." },
          { id: "base", label: "Written in", type: "choice", options: [["10", "Decimal"], ["16", "Hex"], ["2", "Binary"], ["8", "Octal"]] },
          { id: "w", label: "Bits", type: "choice", options: ["8", "16", "32", "64"].map((x) => [x, x]) },
        ]} values={work.state} onChange={(v) => work.set(v)} />
        {got.error && <Note kind="error" className="mt-4">{got.error}</Note>}
        {!got.error && !inside && <Note kind="error" className="mt-4">It needs more than {w} bits, so only the last {w} are below. That is what a program would keep.</Note>}
        <h2 className="tl-label mt-6 mb-3">Press a bit to turn it round</h2>
        <Bits bits={bits} from={w - 1} flip={(i) => put(unsigned(n, w) ^ (1n << BigInt(w - 1 - i)))} />
        <div className="tl-actions mt-4">
          {[["Add 1", u + 1n], ["Take 1 away", u - 1n], ["Turn all round", ~u], ["Double", u << 1n], ["Halve", u >> 1n]].map(([name, x]) => <Button key={name} variant="ghost" onClick={() => put(unsigned(x, w))}>{name}</Button>)}
        </div>
      </div>
      <div className="tl-bench" data-form>
        <div className="tl-panel" aria-live="polite">
          <Rows list={[["Decimal", grouped(inBase(inside ? n : u, 10), 3)], ...(signed(n, w) !== n || !inside ? [["With a sign", grouped(signed(n, w).toString(), 3)]] : []), ...(n < 0n ? [["Without a sign", grouped(u.toString(), 3)]] : []), ["Hex", grouped(inBase(u, 16).toUpperCase(), 4)], ["Octal", inBase(u, 8)], ["Binary", grouped(inBase(u, 2), 4)]]} />
        </div>
        <div className="tl-panel">
          <Fields fields={[{ id: "own", label: "Another base", type: "slider", min: 3, max: 36 }]} values={work.state} onChange={(v) => work.set(v)} />
          <Rows list={[[`Base ${own}`, inBase(u, Number(own)).toUpperCase()], ["Bytes, highest first", bytes.join(" ")], ["Bytes, lowest first", [...bytes].reverse().join(" ")], ["Bits that are 1", String([...bits].filter((b) => b === "1").length), true], ...(point ? [["As a character", point, true]] : [])]} />
        </div>
      </div>
    </div>
  );
}
export const numberBases = { kind: "page", start: { value: "202", base: "10", w: "16", own: 36 }, titleOf: (s) => s.value.slice(0, 40), Page: Bases };

// ── Floating point ─────────────────────────────────────────────
const PARTS = [["minus", "Sign"], ["power", "Exponent"], ["part", "Fraction"]];
function Floats({ work }) {
  const { value, size: s, bits: own } = work.state, size = Number(s), [eb, fb, name] = FORMATS[size];
  const got = useMemo(() => { try { return { bits: own ? BigInt(`0x${own}`) : toBits(readReal(value), size) }; } catch (e) { return { error: saying(e) }; } }, [value, own, size]);
  const bits = got.bits ?? 0n, f = useMemo(() => fromBits(bits, size), [bits, size]), text = bits.toString(2).padStart(size, "0"), mask = (1n << BigInt(size)) - 1n;
  const put = (b) => work.set({ bits: (b & mask).toString(16), value: shortest(b & mask, size) });
  const same = !got.error && (!!own || isExact(value, f.exact)), usual = f.kind === "normal" || f.kind === "small";
  const say = { zero: "Zero has its own bits: all of them 0 behind the sign.", small: "It is so small that the 1 before the dot is gone. Such numbers lose digits.", infinite: "All ones in the exponent and no fraction: infinity.", nan: "All ones in the exponent and something in the fraction: not a number." }[f.kind];
  const lead = f.kind === "small" ? "0" : "1", frac = Number(f.f) / 2 ** fb;
  return (
    <div className="grid gap-4">
      <div className="tl-panel">
        <Fields fields={[{ id: "value", label: "Number", type: "text", hint: "0.1, 1e-7, 1/3 or infinity" }, { id: "size", label: "Kept in", type: "choice", options: [["16", "16 bits"], ["32", "32 bits"], ["64", "64 bits"]], hint: name[0].toUpperCase() + name.slice(1) }]} values={work.state} onChange={(v) => work.set({ ...v, bits: "" })} />
        {got.error ? <Note kind="error" className="mt-4">{got.error}</Note> : (
          <>
            <h2 className="tl-label mt-6">What is really kept</h2>
            <p className="cd-exact" aria-live="polite">{f.exact}</p>
            <p className="tl-hint">{say ?? (same ? "This number fits exactly." : "The nearest one that fits. That is why 0.1 + 0.2 is not quite 0.3.")}</p>
          </>
        )}
        <h2 className="tl-label mt-6 mb-3">Press a bit to turn it round</h2>
        <Bits bits={text} from={size - 1} kindOf={(i) => (i === 0 ? "minus" : i <= eb ? "power" : "part")} flip={(i) => put(bits ^ (1n << BigInt(size - 1 - i)))} />
        <p className="cd-key mt-4">{PARTS.map(([k, w]) => <span key={k} data-kind={k}>{w}</span>)}</p>
        <div className="tl-actions mt-4"><Button variant="ghost" onClick={() => put(bits + 1n)} disabled={f.kind === "infinite" || f.kind === "nan"}>One step on</Button><Button variant="ghost" onClick={() => put(bits - 1n)} disabled={f.kind === "zero" || f.kind === "nan"}>One step back</Button></div>
      </div>
      <div className="tl-bench" data-form>
        <div className="tl-panel">
          <h2 className="tl-label">How it is put together</h2>
          {usual ? <p className="cd-sum"><span data-kind="minus">{f.neg ? "−1" : "+1"}</span> × 2<sup data-kind="power">{f.power}</sup> × <span data-kind="part">{lead === "1" ? (1 + frac) : frac}</span></p> : <p className="cd-sum">{f.exact}</p>}
          <ul className="tl-rows">{[["Sign", f.neg ? "1, below zero" : "0, above zero"], ["Exponent", usual ? `${f.e} − ${f.e ? f.bias : f.bias - 1} = ${f.power}` : String(f.e)], ["Fraction", `${f.f.toLocaleString("en-US")} of ${(1n << BigInt(fb)).toLocaleString("en-US")}`]].map(([k, v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)}</ul>
        </div>
        <div className="tl-panel">
          <h2 className="tl-label">In other words</h2>
          <Rows list={[["Shortest way to write it", shortest(bits, size)], ["Hex", `0x${bits.toString(16).toUpperCase().padStart(size / 4, "0")}`], ...(usual ? [["Gap to the next one", String(2 ** (f.power - fb))]] : [])]} />
        </div>
      </div>
    </div>
  );
}
export const floatingPoint = { kind: "page", start: { value: "0.1", size: "32", bits: "" }, titleOf: (s) => s.value.slice(0, 40), Page: Floats };
