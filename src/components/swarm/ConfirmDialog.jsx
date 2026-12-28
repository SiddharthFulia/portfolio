import { useState } from 'react';
import { Button } from '../ui';
import Dialog from './Dialog';
import { spinner } from './lib/busy';

// Asks before something that can't be undone. `onConfirm` may be async; a
// failure is shown here and the dialog stays open.
export default function ConfirmDialog({ open, onClose, title, children, action = 'Delete', onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const close = () => { setError(null); onClose(); };
  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try { await onConfirm(); close(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={title}
      footer={(
        <>
          <Button onClick={close} autoFocus>Cancel</Button>
          <Button variant="danger" loading={spinner(busy)} onClick={confirm}>{action}</Button>
        </>
      )}
    >
      <div className="sw-dialog-text">{children}</div>
      {error && <p role="alert" className="sw-error">{error}</p>}
    </Dialog>
  );
}
