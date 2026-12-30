// Long work of this folder happens in its own worker, see ../data/slow.js.
import { sideRoom } from "../data/slow.js";

export { count } from "../data/slow.js";
export const { workWith, aside, slow, slowFiles, show, there } = sideRoom();

/** A job on files, with a bar and a stop button. The files are handed over without reading them. */
export const onFiles = (id, work) => Object.assign((files, values, { progress = () => {}, signal } = {}) => (there() ? aside(id, [files, values], Infinity, { progress, signal }) : work(files, values, progress)), { work });
