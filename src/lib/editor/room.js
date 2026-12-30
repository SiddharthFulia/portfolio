// How much can still be uploaded, in plain words, before somebody has waited
// for an upload that can't work. The server has the last word.
import { getLimits, listMedia } from '../../api/editor';
import { bytes } from './doc';

const MB = 1024 * 1024;

/** What still fits. A server that doesn't say how much room it has only knows the limit of the workspace. */
export function roomOf(limits) {
  const own = Math.max(0, limits.maxWorkspaceBytes - limits.usedBytes);
  const left = Math.min(own, limits.roomBytes ?? Infinity);
  return { left, mine: own <= left + MB };       // mine: the visitor's own files take the room
}

const tidy = 'Delete files, projects or finished videos you no longer need.';

/** A sentence for the page, or null while there is plenty of room. */
export function roomNote(limits) {
  if (!limits) return null;
  const { left, mine } = roomOf(limits);
  if (left < 5 * MB) return mine ? `Your files take all of your ${bytes(limits.maxWorkspaceBytes)}. ${tidy}` : 'The server is full right now and takes no new files. Your projects are all still here. Please try again later.';
  if (left < limits.maxFileBytes) return mine ? `You have ${bytes(left)} left for new files. ${tidy}` : `The server is almost full. Right now there is room for ${bytes(left)}.`;
  return null;
}

const words = (file, limits) => {
  const { left, mine } = roomOf(limits);
  const start = `"${file.name}" is ${bytes(file.size)}`;
  if (left < 5 * MB) return mine ? `${start}, and your ${bytes(limits.maxWorkspaceBytes)} are used up. ${tidy}` : `${start}, but the server is full right now. Please try again later.`;
  return `${start}, but only ${bytes(left)} ${mine ? 'of your space ' : ''}are left. ${mine ? tidy : 'Use a smaller file or try again later.'}`;
};

/** Why this file can't be added, or null. Asks again before it says no. */
export async function refusal(file, limits) {
  if (!limits) return null;
  if (file.size > limits.maxFileBytes) return `"${file.name}" is ${bytes(file.size)}. One file can be up to ${bytes(limits.maxFileBytes)}.`;
  if (file.size <= roomOf(limits).left) return null;
  const [now, mine] = await Promise.all([getLimits().catch(() => limits), listMedia().catch(() => [])]);
  // A file that is here already, or partly, needs no new room.
  if (file.size <= roomOf(now).left || mine.some((m) => m.name === file.name && m.bytes === file.size && m.status !== 'failed')) return null;
  return words(file, now);
}
