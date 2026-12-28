import { createWorkspaceKey, workspaceLink } from '../../api/swarm';
import { Button } from '../ui';
import CopyBtn from './CopyBtn';
import Dialog from './Dialog';
import { plural } from './lib/format';
import { session, switchWorkspace, unsavedDocuments } from './state/session';
import { useStore } from './state/tinyStore';

function LinkField({ value, label }) {
  return <input readOnly className="sw-field sw-link-field" value={value} aria-label={label} onFocus={(e) => e.target.select()} />;
}

function UnsavedWarning() {
  const n = unsavedDocuments();
  return n > 0 && <p className="sw-warning">{plural(n, 'document has', 'documents have')} edits you haven't saved. They will be lost.</p>;
}

function ShareDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} title="Share this workspace" footer={<CopyBtn variant="primary" text={() => workspaceLink()} label="Copy link" done="Link copied" link autoFocus />}>
      <div className="sw-dialog-text">
        <p>Anyone who opens this link sees the same chats, memory and documents as you, and can add, change and delete them.</p>
        <p>The link is the only key. Send it only to people you trust with all of it.</p>
      </div>
      <LinkField value={workspaceLink()} label="Link to this workspace" />
    </Dialog>
  );
}

function KeepOldLink() {
  const link = workspaceLink();
  return (
    <>
      <p>To come back to the workspace you have now, you need its link. Nobody can recover it for you.</p>
      <CopyBtn text={link} label="Copy link to my current workspace" done="Link copied" link />
    </>
  );
}

function NewWorkspaceDialog({ open, onClose, onSwitched }) {
  const start = () => { switchWorkspace(createWorkspaceKey()); onSwitched(); onClose(); };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Start a new workspace?"
      footer={<><Button onClick={onClose} autoFocus>Cancel</Button><Button variant="primary" onClick={start}>Start new workspace</Button></>}
    >
      <div className="sw-dialog-text">
        <p>You get an empty one: no chats, no memory, no documents.</p>
        <KeepOldLink />
        <UnsavedWarning />
      </div>
    </Dialog>
  );
}

function JoinDialog({ invite, onClose, onSwitched }) {
  const chats = useStore(session, (s) => s.chats);
  const used = chats.items.length > 0;
  const join = () => { switchWorkspace(invite); onSwitched(); onClose(); };
  return (
    <Dialog
      open={!!invite}
      onClose={onClose}
      title="Join a shared workspace?"
      footer={<><Button onClick={onClose}>Stay here</Button><Button variant="primary" onClick={join} autoFocus>Join workspace</Button></>}
    >
      <div className="sw-dialog-text">
        <p>You and the person who sent this link will both see the same chats, memory and documents. Either of you can add, change and delete them.</p>
        {used && <KeepOldLink />}
        <UnsavedWarning />
      </div>
    </Dialog>
  );
}

/** view: 'share' | 'new' | null.  invite: the key from a share link, or null. */
export default function WorkspaceDialogs({ view, invite, onClose, onInviteClosed, onSwitched }) {
  return (
    <>
      <ShareDialog open={view === 'share' && !invite} onClose={onClose} />
      <NewWorkspaceDialog open={view === 'new' && !invite} onClose={onClose} onSwitched={onSwitched} />
      <JoinDialog invite={invite} onClose={onInviteClosed} onSwitched={onSwitched} />
    </>
  );
}
