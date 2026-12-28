import { useCallback, useEffect, useImperativeHandle, forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, Check, FileText, LoaderCircle, Mic, Paperclip, Square, X } from 'lucide-react';
import { Button } from '../ui';
import IconBtn from './IconBtn';
import SendNote from './SendNote';
import { ACCEPT, MAX_DOCS, isImage, readDocument, readImage } from './lib/attachments';
import { useNow } from './lib/clock';
import { countdown } from './lib/format';
import { canRecord, useRecorder } from './lib/useRecorder';
import { clearHold, getDraft, heldUntil, restored, send, session, setDraft, stopRun } from './state/session';
import { useStore } from './state/tinyStore';

const MAX_TEXT = 8000;
const EMPTY = { text: '', image: null, docs: [] };

function Attachments({ image, docs, onRemoveImage, onRemoveDoc }) {
  if (!image && !docs.length) return null;
  return (
    <ul className="sw-attachments" aria-label="Attached">
      {image && (
        <li>
          <img src={image.dataUrl} alt="" />
          <span>{image.name}</span>
          <IconBtn label={`Remove ${image.name}`} icon={X} size={14} onClick={onRemoveImage} />
        </li>
      )}
      {docs.map((d, i) => (
        <li key={`${d.name}${i}`}>
          <FileText size={16} aria-hidden="true" />
          <span>{d.name}</span>
          <IconBtn label={`Remove ${d.name}`} icon={X} size={14} onClick={() => onRemoveDoc(i)} />
        </li>
      ))}
    </ul>
  );
}

// The message box. Keeps its own text, so typing renders nothing else.
// `draftId` names the chat the draft belongs to.
const Composer = forwardRef(function Composer({ draftId, activeRunId, autoFocus }, ref) {
  const [draft, setLocal] = useState(() => getDraft(draftId) || EMPTY);
  const [problem, setProblem] = useState(null);
  const [reading, setReading] = useState(false);
  const input = useRef(null);
  const files = useRef(null);
  const latest = useRef(draft);

  const update = useCallback((change) => {
    const next = { ...latest.current, ...(typeof change === 'function' ? change(latest.current) : change) };
    latest.current = next;
    setDraft(draftId, next);
    setLocal(next);
  }, [draftId]);

  // Another chat has its own unfinished message.
  const shownFor = useRef(draftId);
  useLayoutEffect(() => {
    if (shownFor.current === draftId) return;
    shownFor.current = draftId;
    latest.current = getDraft(draftId) || EMPTY;
    setLocal(latest.current);
    setProblem(null);
  }, [draftId]);

  const focus = useCallback(() => {
    const el = input.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  // Opening the keyboard uninvited would hide half of a phone screen.
  useEffect(() => { if (autoFocus && window.matchMedia('(hover: hover)').matches) focus(); }, [autoFocus, draftId, focus]);

  const addFiles = useCallback(async (list) => {
    setProblem(null);
    setReading(true);
    const issues = [];
    for (const file of list) {
      try {
        if (isImage(file)) {
          const image = await readImage(file);
          update({ image });
        } else {
          if (latest.current.docs.length >= MAX_DOCS) throw new Error(`You can attach up to ${MAX_DOCS} documents.`);
          const doc = await readDocument(file);
          update((d) => ({ docs: [...d.docs, doc] }));
        }
      } catch (err) { issues.push(err.message); }
    }
    setReading(false);
    if (issues.length) setProblem([...new Set(issues)].join(' '));
    focus();
  }, [update, focus]);

  useImperativeHandle(ref, () => ({ addFiles, focus }), [addFiles, focus]);

  // A message that was refused, or taken back to edit, returns to the box.
  const restore = useStore(session, (s) => s.restore);
  useEffect(() => {
    if (!restore) return;
    const back = restore.draft;
    update((d) => ({
      text: d.text && back.text ? `${back.text}\n\n${d.text}` : back.text || d.text,
      image: back.image || d.image,
      docs: [...back.docs, ...d.docs].slice(0, MAX_DOCS),
    }));
    restored(restore.id);
    focus();
  }, [restore, update, focus]);

  const recorder = useRecorder({
    onText: (said) => { update((d) => ({ text: d.text.trim() ? `${d.text.trimEnd()} ${said}` : said })); requestAnimationFrame(focus); },
    onError: setProblem,
  });

  const until = useStore(session, heldUntil);
  const now = useNow(!!until);
  const paused = until > now;
  const over = draft.text.length - MAX_TEXT;
  const hasContent = !!(draft.text.trim() || draft.image || draft.docs.length);
  const canSend = hasContent && !paused && over <= 0 && !reading && recorder.state === 'idle';

  const submit = () => {
    if (!canSend) return;
    const { text, image, docs } = latest.current;
    update(EMPTY);
    setProblem(null);
    send({ text: text.trim(), image, docs });
    focus();
  };

  const onKeyDown = (e) => {
    // While an input method is composing, Enter picks a word.
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    submit();
  };

  const onPaste = (e) => {
    const pasted = [...e.clipboardData.files];
    if (!pasted.length || e.clipboardData.getData('text/plain')) return;
    e.preventDefault();
    addFiles(pasted);
  };

  const recording = recorder.state === 'recording';
  return (
    <div className="sw-composer-wrap">
      <SendNote problem={problem} onDismiss={() => { setProblem(null); clearHold(); }} />
      <form
        className="sw-composer"
        data-recording={recording || undefined}
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        onClick={(e) => { if (e.target === e.currentTarget) focus(); }}
      >
        <Attachments
          image={draft.image}
          docs={draft.docs}
          onRemoveImage={() => update({ image: null })}
          onRemoveDoc={(i) => update((d) => ({ docs: d.docs.filter((_, j) => j !== i) }))}
        />
        <div className="sw-grow" data-text={`${draft.text}\n`}>
          <textarea
            ref={input}
            rows={1}
            value={draft.text}
            onChange={(e) => update({ text: e.target.value })}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={activeRunId ? 'Add another message' : 'Ask for anything'}
            aria-label="Message"
            enterKeyHint="send"
            data-lenis-prevent
            className="show-scrollbar"
          />
        </div>
        <div className="sw-composer-row">
          <input ref={files} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
          {recording ? (
            <div className="sw-recording">
              <i aria-hidden="true" />
              <span className="sw-time" role="timer" aria-label="Recording">{countdown(recorder.seconds * 1000)}</span>
              <Button variant="subtle" onClick={recorder.cancel}>Discard</Button>
              <Button icon={<Check size={16} aria-hidden="true" />} onClick={recorder.finish}>Use it</Button>
            </div>
          ) : (
            <>
              <IconBtn label="Attach an image or text files" icon={Paperclip} loading={reading} onClick={() => files.current.click()} />
              {canRecord() && (
                <IconBtn
                  label={recorder.state === 'transcribing' ? 'Turning your speech into text' : 'Speak your message'}
                  icon={recorder.state === 'transcribing' ? LoaderCircle : Mic}
                  className={recorder.state === 'transcribing' ? 'sw-spin-icon' : ''}
                  disabled={recorder.state === 'transcribing'}
                  onClick={recorder.start}
                />
              )}
            </>
          )}
          <span className="sw-composer-gap">
            {over > 0 && <span className="sw-over" role="alert">{over.toLocaleString()} characters too long</span>}
            {paused && !recording && <span className="sw-time" aria-hidden="true">{countdown(until - now)}</span>}
          </span>
          {activeRunId && <StopButton runId={activeRunId} />}
          <IconBtn label="Send" icon={ArrowUp} size={20} className="sw-send" disabled={!canSend} htmlType="submit" variant="primary" />
        </div>
      </form>
    </div>
  );
});
export default Composer;

function StopButton({ runId }) {
  return (
    <Button className="sw-stop" icon={<Square size={12} fill="currentColor" aria-hidden="true" />} onClick={() => stopRun(runId)}>Stop</Button>
  );
}
