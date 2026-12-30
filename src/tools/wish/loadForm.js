// The form and its drawing are a download of their own. It starts when somebody
// reaches for one of the ways in, so the window has it when it opens.
let form = null, loading = null;

export const loadedForm = () => form;
export const loadForm = () => (loading ??= import("./WishForm").then((m) => (form = m.default), (error) => { loading = null; throw error; }));

const reach = () => { loadForm().catch(() => {}); }; // the window tells them, if they open it
export const warm = { onPointerEnter: reach, onFocus: reach, onTouchStart: reach };
