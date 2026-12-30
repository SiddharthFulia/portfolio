// The agent chat, at /ai/chat and /ai/chat/:chatId. This file is layout and
// routing only; the conversation lives in components/swarm/state/session.js.

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { getWorkspaceKey, keyFromHash } from '../../api/swarm';
import { notice } from '../../lib/notice';
import { preloadMarkdown } from '../../components/swarm/Answer';
import { warmUp as warmUpCord } from '../../components/swarm/cord/scene';
import ChatList from '../../components/swarm/ChatList';
import Composer from '../../components/swarm/Composer';
import Dialog from '../../components/swarm/Dialog';
import EmptyState from '../../components/swarm/EmptyState';
import Header from '../../components/swarm/Header';
import Thread from '../../components/swarm/Thread';
import WorkspaceDialogs from '../../components/swarm/WorkspaceDialogs';
import { useKeyboardInset, useMedia } from '../../components/swarm/lib/hooks';
import { Button } from '../../components/ui';
import { library, markSeen, openDocument } from '../../components/swarm/state/library';
import { chatAddressSet, draftKey, enter, openChat, send, session, startNewChat } from '../../components/swarm/state/session';
import { useStore } from '../../components/swarm/state/tinyStore';
import '../../components/swarm/swarm.css';

const loadPanel = () => import('../../components/swarm/panel/SidePanel');
const SidePanel = lazy(loadPanel);

const LAYOUT_KEY = 'sid-swarm-layout';
const savedLayout = () => { try { return JSON.parse(localStorage.getItem(LAYOUT_KEY)) || {}; } catch { return {}; } };

// A prompt handed over by another page is sent once, however often this mounts.
let handled = null;

export default function AgentChat() {
  const { chatId = null } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const app = useRef(null);
  const composer = useRef(null);
  const thread = useStore(session, (s) => s.thread);

  const roomForList = useMedia('(min-width: 900px)');
  const roomForPanel = useMedia('(min-width: 73.75em)');
  const [layout, setLayout] = useState(() => ({ list: true, panel: false, ...savedLayout() }));
  const [drawer, setDrawer] = useState(null);     // 'list' | 'panel', on small screens
  const [tab, setTab] = useState('memory');
  const [dialog, setDialog] = useState(null);     // 'share' | 'new'
  const [invite, setInvite] = useState(null);     // key from a share link
  const [dropping, setDropping] = useState(false);

  useKeyboardInset(app);
  useEffect(() => enter(), []);
  useEffect(() => { openChat(chatId); }, [chatId]);
  useEffect(() => {
    const warm = () => { preloadMarkdown(); loadPanel().catch(() => {}); warmUpCord(app.current); };
    if (!window.requestIdleCallback) { const t = setTimeout(warm, 1200); return () => clearTimeout(t); }
    const idle = requestIdleCallback(warm, { timeout: 3000 });
    return () => cancelIdleCallback(idle);
  }, []);

  // The first message creates the chat; give it its own address.
  useEffect(() => {
    if (!thread.created) return;
    chatAddressSet();
    if (thread.chatId !== chatId) navigate(`/ai/chat/${encodeURIComponent(thread.chatId)}`, { replace: true });
  }, [thread.created, thread.chatId, chatId, navigate]);

  useEffect(() => {
    if (thread.title) document.title = `${thread.title} · AI Chat · Siddharth Fulia`;
  }, [thread.title, location.key]);

  // A share link: take the key out of the address before anything else.
  useEffect(() => {
    if (!location.hash.startsWith('#join=')) return;
    const key = keyFromHash(location.hash);
    window.history.replaceState(window.history.state, '', location.pathname + location.search);
    navigate(location.pathname + location.search, { replace: true, state: location.state });
    if (!key) notice.warning("That share link isn't complete. Ask for it again and copy the whole link.");
    else if (key === getWorkspaceKey()) notice.info('You are already in this workspace.');
    else setInvite(key);
  }, [location, navigate]);

  // A prompt typed on another page.
  useEffect(() => {
    const prompt = location.state?.prompt;
    if (typeof prompt !== 'string' || !prompt.trim() || handled === location.key) return;
    handled = location.key;
    navigate(location.pathname, { replace: true, state: null });
    startNewChat();
    send({ text: prompt.trim(), image: null, docs: [] });
  }, [location, navigate]);

  const remember = (patch) => setLayout((l) => {
    const next = { ...l, ...patch };
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(next)); } catch { /* not remembered */ }
    return next;
  });
  const panelOpen = roomForPanel ? layout.panel : drawer === 'panel';
  const setPanel = useCallback((open) => {
    if (window.matchMedia('(min-width: 73.75em)').matches) remember({ panel: open });
    else setDrawer(open ? 'panel' : null);
    if (open) markSeen();
  }, []);

  const goTo = (id) => { setDrawer(null); navigate(id ? `/ai/chat/${encodeURIComponent(id)}` : '/ai/chat'); };
  const newChat = () => {
    startNewChat();
    if (chatId) goTo(null); else setDrawer(null);
    requestAnimationFrame(() => composer.current?.focus());
  };

  const showDocument = useCallback((docId) => {
    setTab('documents');
    setPanel(true);
    openDocument(docId);
  }, [setPanel]);
  const showMemory = useCallback(() => { setTab('memory'); setPanel(true); }, [setPanel]);

  // Files can be dropped anywhere on the conversation.
  const depth = useRef(0);
  const hasFiles = (e) => [...e.dataTransfer.types].includes('Files');
  const drop = {
    onDragEnter: (e) => { if (hasFiles(e)) { e.preventDefault(); depth.current += 1; setDropping(true); } },
    onDragOver: (e) => { if (hasFiles(e)) e.preventDefault(); },
    onDragLeave: (e) => { if (hasFiles(e)) { depth.current -= 1; if (depth.current <= 0) { depth.current = 0; setDropping(false); } } },
    onDrop: (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setDropping(false);
      composer.current?.addFiles([...e.dataTransfer.files]);
    },
  };

  const empty = !thread.chatId && !thread.messages.length;
  const list = <ChatList currentId={thread.chatId} onOpen={goTo} onNew={newChat} onCollapse={roomForList ? () => remember({ list: false }) : undefined} />;
  const panel = (
    <Suspense fallback={<div className="sw-panel" aria-busy="true" />}>
      <SidePanel tab={tab} onTab={setTab} onClose={() => setPanel(false)} />
    </Suspense>
  );

  return (
    <div ref={app} className="sw-app">
      {roomForList && layout.list && <aside className="sw-side sw-side-list" aria-label="Chats">{list}</aside>}

      <section className="sw-main" aria-label="Conversation" {...drop}>
        <Header
          title={thread.title}
          listHidden={!roomForList || !layout.list}
          onShowList={() => (roomForList ? remember({ list: true }) : setDrawer('list'))}
          onNew={newChat}
          panelOpen={panelOpen}
          onTogglePanel={() => setPanel(!panelOpen)}
          onDialog={setDialog}
        />
        {thread.status === 'error' ? (
          <div className="sw-lost">
            <h2>{thread.error.status === 404 ? "This chat isn't in your workspace" : "This chat couldn't be loaded"}</h2>
            <p>{thread.error.status === 404 ? 'It may have been deleted, or it belongs to a workspace you need a share link for.' : thread.error.message}</p>
            <div>
              {thread.error.status !== 404 && <Button variant="primary" onClick={() => openChat(chatId)}>Try again</Button>}
              <Button onClick={newChat}>Start a new chat</Button>
            </div>
          </div>
        ) : empty ? (
          <div className="sw-scroll" data-lenis-prevent><EmptyState onPick={(prompt) => send({ text: prompt, image: null, docs: [] })} /></div>
        ) : thread.status === 'loading' ? (
          <div className="sw-scroll"><div className="sw-column sw-skeleton" role="status" aria-label="Loading the chat">{[40, 92, 78, 86].map((w) => <i key={w} style={{ width: `${w}%` }} />)}</div></div>
        ) : (
          <Thread thread={thread} onOpenDocument={showDocument} onOpenMemory={showMemory} />
        )}
        {thread.status !== 'error' && (
          <Composer ref={composer} draftId={draftKey(thread.chatId)} activeRunId={thread.runs[0]?.runId || null} autoFocus={empty} />
        )}
        <div className="sw-drop" data-show={dropping || undefined} aria-hidden={!dropping}>Drop images or text files to attach them</div>
      </section>

      {roomForPanel && layout.panel && <aside className="sw-side sw-side-panel" aria-label="Memory and documents">{panel}</aside>}

      {!roomForList && <Dialog open={drawer === 'list'} onClose={() => setDrawer(null)} side="left" title="Chats">{list}</Dialog>}
      {!roomForPanel && <Dialog open={drawer === 'panel'} onClose={() => setDrawer(null)} side="right" title="Memory and documents" hideTitle>{panel}</Dialog>}

      <WorkspaceDialogs
        view={dialog}
        invite={invite}
        onClose={() => setDialog(null)}
        onInviteClosed={() => setInvite(null)}
        onSwitched={() => { setDrawer(null); navigate('/ai/chat', { replace: true }); }}
      />
      <UnsavedGuard />
    </div>
  );
}

// The browser asks before a reload or closed tab throws away document edits.
function UnsavedGuard() {
  const unsaved = useStore(library, (s) => Object.keys(s.drafts).length > 0);
  useEffect(() => {
    if (!unsaved) return undefined;
    const ask = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [unsaved]);
  return null;
}
