// Every action of the editor in one list. Keys, menus, the shortcuts overview
// and the tool search are all made from it.
import {
  ALargeSmall, ArrowLeftToLine, ArrowRightToLine, AudioLines, Blend, Bookmark, Captions, ChevronsLeftRight, Clapperboard, ClipboardPaste, Copy, CopyPlus, Crop,
  Download, FlipHorizontal2, FlipVertical2, FoldHorizontal, Frame, Gauge, Image, Keyboard, LayoutTemplate, Magnet, Maximize, Mic, Move, Music, Palette, PictureInPicture2, Play, Redo2, Repeat,
  Rewind, RotateCw, Save, Scissors, Search, Shapes, SlidersHorizontal, Snowflake, Sparkles, SquareSplitHorizontal, Trash2, Type, Undo2, Volume2, Wand2, ZoomIn, ZoomOut,
} from 'lucide-react';
import { selected } from '../../lib/editor/store';

export const TOOLS = [
  { id: 'media', label: 'Media', icon: Clapperboard },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'captions', label: 'Captions', icon: Captions },
  { id: 'elements', label: 'Elements', icon: Shapes },
  { id: 'sound', label: 'Sound', icon: Music },
  { id: 'transitions', label: 'Transitions', icon: Blend },
  { id: 'looks', label: 'Looks', icon: Palette },
  { id: 'ready', label: 'Finishes', icon: Sparkles },
];

const some = (s) => s.selection.length > 0;
const media = (s) => selected(s).some(({ clip }) => clip.type === 'media');
const picture = (s) => selected(s).some(({ track }) => track.kind === 'visual');
const filled = (s) => s.doc.tracks.some((t) => t.clips.length);
const sounding = (s) => selected(s).some(({ clip }) => clip.type === 'media' && s.media[clip.mediaId]?.kind !== 'image');

/** `ui` holds what only the page can do: open a panel, a tab, a dialog. */
export function makeCommands({ store, player, actions, saver }, ui) {
  const c = (id, group, label, icon, keys, run, more = {}) => ({ id, group, label, icon, keys: keys ? [].concat(keys) : [], run, ...more });
  const tab = (id, label, icon, name, words, enabled, focus) => c(`open-${id}`, 'Tools', label, icon, null, () => ui.openTab(name, focus), { words, enabled, needs: 'Pick a clip first' });
  return [
    c('play', 'Play', 'Play or pause', Play, ['Space', 'K'], () => player.toggle(), { enabled: filled }),
    c('back', 'Play', 'Back one frame', null, 'ArrowLeft', () => player.step(-1), { repeat: true }),
    c('ahead', 'Play', 'Ahead one frame', null, 'ArrowRight', () => player.step(1), { repeat: true }),
    c('back1', 'Play', 'Back one second', null, ['Shift+ArrowLeft', 'J'], () => player.seek(player.time - 1), { repeat: true }),
    c('ahead1', 'Play', 'Ahead one second', null, ['Shift+ArrowRight', 'L'], () => player.seek(player.time + 1), { repeat: true }),
    c('prev', 'Play', 'To the cut before', null, 'ArrowUp', () => actions.nextStop(-1), { repeat: true }),
    c('next', 'Play', 'To the next cut', null, 'ArrowDown', () => actions.nextStop(1), { repeat: true }),
    c('start', 'Play', 'To the start', null, 'Home', () => player.seek(0)),
    c('end', 'Play', 'To the end', null, 'End', () => player.seek(player.length)),
    c('loop', 'Play', 'Play in a loop', Repeat, 'Shift+L', () => store.set((s) => ({ loop: !s.loop }))),
    c('full', 'Play', 'Full screen', Maximize, 'Shift+F', () => ui.fullscreen()),

    c('split', 'Cut', 'Split', SquareSplitHorizontal, ['S', 'Mod+B'], () => actions.split(false), { enabled: filled, words: 'cut razor blade divide' }),
    c('split-all', 'Cut', 'Split on all tracks', Scissors, 'Shift+S', () => actions.split(true), { enabled: filled, words: 'cut razor blade' }),
    c('trim-start', 'Cut', 'Cut away everything before', ArrowLeftToLine, 'Q', () => actions.trimTo('start'), { enabled: filled, words: 'trim shorten beginning' }),
    c('trim-end', 'Cut', 'Cut away everything after', ArrowRightToLine, 'W', () => actions.trimTo('end'), { enabled: filled, words: 'trim shorten ending' }),
    c('delete', 'Cut', 'Delete', Trash2, ['Delete', 'Backspace'], () => actions.remove(false), { enabled: some, words: 'remove' }),
    c('ripple', 'Cut', 'Delete and close the gap', FoldHorizontal, ['Shift+Delete', 'Shift+Backspace'], () => actions.remove(true), { enabled: some, words: 'ripple remove' }),
    c('gaps', 'Cut', 'Close gaps', ChevronsLeftRight, 'Shift+G', () => actions.closeGaps(), { enabled: filled, words: 'empty space ripple' }),
    c('freeze', 'Cut', 'Freeze frame', Snowflake, 'F', () => actions.freeze(), { enabled: filled, words: 'still hold pause picture' }),
    c('reverse', 'Cut', 'Play backwards', Rewind, 'R', () => actions.reverse(), { enabled: sounding, words: 'reverse' }),
    c('detach', 'Cut', 'Detach sound', AudioLines, 'Shift+D', () => actions.detach(), { enabled: (s) => selected(s).some(({ clip, track }) => track.kind === 'visual' && clip.type === 'media' && s.media[clip.mediaId]?.kind === 'video'), words: 'audio separate unlink' }),

    c('undo', 'Edit', 'Undo', Undo2, 'Mod+Z', () => store.undo(), { enabled: (s) => s.past.length > 0, repeat: true }),
    c('redo', 'Edit', 'Redo', Redo2, ['Mod+Shift+Z', 'Mod+Y'], () => store.redo(), { enabled: (s) => s.future.length > 0, repeat: true }),
    c('cut', 'Edit', 'Cut to the clipboard', Scissors, 'Mod+X', () => actions.cut(), { enabled: some }),
    c('copy', 'Edit', 'Copy', Copy, 'Mod+C', () => actions.copy(), { enabled: some }),
    c('paste', 'Edit', 'Paste', ClipboardPaste, 'Mod+V', () => actions.paste()),
    c('duplicate', 'Edit', 'Duplicate', CopyPlus, 'Mod+D', () => actions.duplicate(), { enabled: some, words: 'copy again' }),
    c('all', 'Edit', 'Select everything', null, 'Mod+A', () => actions.selectAll(), { enabled: filled }),
    c('none', 'Edit', 'Select nothing', null, 'Escape', () => ui.escape()),
    c('clip-prev', 'Edit', 'Select the clip before', null, '[', () => ui.walk(-1), { enabled: filled, repeat: true }),
    c('clip-next', 'Edit', 'Select the next clip', null, ']', () => ui.walk(1), { enabled: filled, repeat: true }),
    c('settings', 'Edit', 'Go to the settings of the clip', SlidersHorizontal, 'Enter', () => ui.focusInspector(), { enabled: some }),
    c('nudge-back', 'Edit', 'Move one frame earlier', null, 'Alt+ArrowLeft', () => actions.nudge(-1), { enabled: some, repeat: true }),
    c('nudge-ahead', 'Edit', 'Move one frame later', null, 'Alt+ArrowRight', () => actions.nudge(1), { enabled: some, repeat: true }),
    c('nudge-back10', 'Edit', 'Move ten frames earlier', null, 'Alt+Shift+ArrowLeft', () => actions.nudge(-10), { enabled: some, repeat: true }),
    c('nudge-ahead10', 'Edit', 'Move ten frames later', null, 'Alt+Shift+ArrowRight', () => actions.nudge(10), { enabled: some, repeat: true }),
    c('lift', 'Edit', 'Move one track up', null, 'Alt+ArrowUp', () => actions.lift(1), { enabled: some }),
    c('lower', 'Edit', 'Move one track down', null, 'Alt+ArrowDown', () => actions.lift(-1), { enabled: some }),

    c('marker', 'Timeline', 'Set or remove a marker', Bookmark, 'M', () => actions.marker()),
    c('snap', 'Timeline', 'Snapping on or off', Magnet, 'N', () => store.set((s) => ({ snapping: !s.snapping }))),
    c('magnet', 'Timeline', 'Keep main clips together', FoldHorizontal, 'Shift+M', () => actions.magnet(), { words: 'magnet ripple gaps' }),
    c('zoom-in', 'Timeline', 'Zoom in', ZoomIn, ['+', '='], () => ui.zoom(1.5), { repeat: true }),
    c('zoom-out', 'Timeline', 'Zoom out', ZoomOut, '-', () => ui.zoom(1 / 1.5), { repeat: true }),
    c('fit', 'Timeline', 'Show the whole project', ChevronsLeftRight, 'Shift+Z', () => ui.fit(), { words: 'zoom fit' }),
    c('range-from', 'Timeline', 'Range starts here', null, 'I', () => actions.setRange('from'), { enabled: filled, words: 'in point' }),
    c('range-to', 'Timeline', 'Range ends here', null, 'O', () => actions.setRange('to'), { enabled: filled, words: 'out point' }),
    c('range-none', 'Timeline', 'Remove the range', null, 'Shift+X', () => store.set({ range: null }), { enabled: (s) => !!s.range }),

    c('add-files', 'Project', 'Add files', Clapperboard, 'Mod+I', () => ui.pickFiles(), { words: 'upload import video photo music open' }),
    c('export', 'Project', 'Export', Download, 'Mod+E', () => ui.openExport(), { words: 'download render save mp4 gif mp3 webm' }),
    c('save', 'Project', 'Save now', Save, 'Mod+S', () => saver.flush().catch(() => {})),
    c('find', 'Project', 'Find a tool', Search, ['Mod+K', '/'], () => ui.openFinder()),
    c('keys', 'Project', 'Keyboard shortcuts', Keyboard, '?', () => ui.openKeys()),

    ...TOOLS.map((t, i) => c(`tool-${t.id}`, 'Panels', t.label, t.icon, String(i + 1), () => ui.openTool(t.id), { words: { sound: 'music voice record audio', elements: 'shapes stickers arrows', captions: 'subtitles srt', ready: 'templates themes styles', looks: 'filters lut colour', transitions: 'fade wipe slide', media: 'files upload videos photos', text: 'titles fonts letters' }[t.id] })),

    c('add-text', 'Tools', 'Add a text', ALargeSmall, 'T', () => ui.addText(), { words: 'title write' }),
    c('voice', 'Tools', 'Record your voice', Mic, null, () => ui.openTool('sound', 'record'), { words: 'voice-over microphone narration' }),
    c('crop', 'Tools', 'Crop', Crop, 'C', () => ui.crop(), { enabled: (s) => selected(s).some(({ clip, track }) => track.kind === 'visual' && clip.type === 'media'), needs: 'Pick a video or photo first', words: 'cut out frame ratio' }),
    c('flip-h', 'Tools', 'Flip sideways', FlipHorizontal2, null, () => actions.patch('Flip', (x) => ({ flipH: !x.flipH })), { enabled: picture, words: 'mirror horizontal' }),
    c('flip-v', 'Tools', 'Flip upside down', FlipVertical2, null, () => actions.patch('Flip', (x) => ({ flipV: !x.flipV })), { enabled: picture, words: 'mirror vertical' }),
    c('turn', 'Tools', 'Turn by 90 degrees', RotateCw, null, () => actions.patch('Turn', (x) => ({ rotation: ((x.rotation + 90 + 180) % 360) - 180 })), { enabled: picture, words: 'rotate' }),
    c('pip', 'Tools', 'Picture in picture', PictureInPicture2, null, () => ui.pip(), { enabled: (s) => selected(s).some(({ clip, track }) => track.kind === 'visual' && clip.type === 'media'), needs: 'Pick a video or photo first', words: 'overlay small corner layer' }),
    tab('position', 'Position, size and rotation', Move, 'picture', 'move scale rotate opacity transparent place', picture),
    tab('blend', 'Blend mode', Blend, 'picture', 'multiply screen overlay', picture),
    tab('mask', 'Mask: circle, star, heart', Shapes, 'picture', 'round corners shape cut out', picture),
    tab('colour', 'Adjust colours', SlidersHorizontal, 'colour', 'brightness contrast saturation temperature tint hue gamma correction', media),
    tab('chroma', 'Remove a green screen', Wand2, 'colour', 'chroma key background removal colour', media),
    tab('blur', 'Blur, pixelate, sharpen', Image, 'effects', 'soft focus mosaic censor', media),
    tab('grain', 'Vignette and grain', Image, 'effects', 'film noise dark corners', media),
    tab('speed', 'Speed', Gauge, 'motion', 'slow motion fast timelapse', sounding),
    tab('animate', 'Animate in and out', Sparkles, 'motion', 'entrance exit movement ken burns zoom', picture),
    tab('keyframes', 'Keyframes', Move, 'motion', 'animate movement over time easing', picture),
    tab('volume', 'Volume and fades', Volume2, 'sound', 'louder quieter mute fade', sounding),
    tab('denoise', 'Reduce noise', AudioLines, 'sound', 'hiss hum clean audio', sounding),
    tab('duck', 'Lower music under speech', AudioLines, 'sound', 'ducking voice', sounding),
    tab('eq', 'Bass and treble', AudioLines, 'sound', 'equalizer tone pan', sounding),
    c('shape', 'Tools', 'Shape and background of the video', Frame, null, () => ui.openProject(), { words: 'aspect ratio size vertical square 16:9 9:16 blurred background colour fps' }),
    c('templates', 'Tools', 'Ready-made titles', LayoutTemplate, null, () => ui.openTool('text', 'titles'), { words: 'templates lower third intro outro name' }),
  ];
}

// ── Keys ───────────────────────────────────────────────────────

export function comboOf(e) {
  let key = e.key === ' ' ? 'Space' : e.key;
  if (key.length === 1) key = key.toUpperCase();
  // With Alt, some keyboards type another sign: go by the place of the key.
  if (e.altKey && /^Key[A-Z]$/.test(e.code)) key = e.code.slice(3);
  const sign = key.length === 1 && !/[A-Z0-9]/.test(key);
  return [(e.metaKey || e.ctrlKey) && 'Mod', e.altKey && 'Alt', e.shiftKey && !sign && 'Shift', key].filter(Boolean).join('+');
}

const typing = (el) => el?.isContentEditable || el?.tagName === 'TEXTAREA' || el?.tagName === 'SELECT' || (el?.tagName === 'INPUT' && !/^(checkbox|radio|button|range|color|file)$/.test(el.type));
const ownKeys = (el) => {
  if (!el?.closest) return '';
  if (el.closest('[role=slider], [role=separator], input[type=radio], [role=menu], [role=listbox]')) return 'arrows';
  if (el.closest('[role=radio], [role=tab]') && el.matches(':focus-visible')) return 'arrows'; // after a click they step through the video
  if (el.closest('button, a[href], [role=button], input, summary') && el.matches(':focus-visible')) return 'press';
  return '';
};

export function bindKeys(commands, store) {
  const map = new Map();
  for (const c of commands) for (const k of c.keys) map.set(k, c);
  const down = (e) => {
    if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.('[role=menu]')) return;      // an open menu has its own keys
    const combo = comboOf(e);
    const cmd = map.get(combo);
    if (!cmd) return;
    // The cropper has its own keys; only undo and the way out work beside them.
    if (store.get().stage === 'crop' && combo !== 'Escape' && !combo.startsWith('Mod+')) return;
    if (typing(e.target) && !(combo.startsWith('Mod+') && ['save', 'export', 'find'].includes(cmd.id))) return;
    const own = ownKeys(e.target);
    if (own === 'arrows' && /Arrow|Home|End/.test(combo) && !/Alt/.test(combo)) return;
    if (own && /^(Space|Enter)$/.test(combo)) return;
    if (combo === 'Mod+C' && String(window.getSelection())) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat && !cmd.repeat) return;
    if (cmd.enabled && !cmd.enabled(store.get())) return;
    cmd.run();
  };
  // A button that was clicked keeps the focus: Space should play, not press it again.
  const up = (e) => { if (e.key === ' ' && !typing(e.target) && !ownKeys(e.target)) e.preventDefault(); };
  window.addEventListener('keydown', down, true);
  window.addEventListener('keyup', up, true);
  return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up, true); };
}
