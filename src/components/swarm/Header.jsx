import { Ellipsis, FolderPlus, PanelLeft, PanelRight, Share2, SquarePen } from 'lucide-react';
import { Button } from '../ui';
import IconBtn from './IconBtn';
import Menu from './Menu';
import { library } from './state/library';
import { useStore } from './state/tinyStore';

export default function Header({ title, listHidden, onShowList, onNew, panelOpen, onTogglePanel, onDialog }) {
  const unseen = useStore(library, (s) => s.unseen);
  const news = !panelOpen && unseen > 0;
  return (
    <header className="sw-header">
      {listHidden && (
        <>
          <IconBtn label="Show chats" icon={PanelLeft} onClick={onShowList} />
          <IconBtn label="New chat" icon={SquarePen} onClick={onNew} />
        </>
      )}
      <h1 title={title || undefined}>{title || 'New chat'}</h1>
      <Button
        className="sw-panel-toggle"
        variant="subtle"
        aria-pressed={panelOpen}
        aria-label={news ? 'Memory and documents, something new' : 'Memory and documents'}
        icon={<PanelRight size={18} strokeWidth={1.75} aria-hidden="true" />}
        onClick={onTogglePanel}
      >
        <span className="sw-wide-only">Memory and documents</span>
        {news && <i className="sw-news" aria-hidden="true" />}
      </Button>
      <Menu
        label="Workspace options"
        icon={Ellipsis}
        items={[
          { label: 'Share workspace', icon: Share2, onSelect: () => onDialog('share') },
          { label: 'New workspace', icon: FolderPlus, onSelect: () => onDialog('new') },
        ]}
      />
    </header>
  );
}
