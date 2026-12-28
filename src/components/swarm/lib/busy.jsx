import { LoaderCircle } from 'lucide-react';

// For a Button's `loading`. antd's own spinner leaves an invisible "loading"
// icon behind when the answer comes back before its entrance has started.
const SPINNER = { icon: <LoaderCircle size={14} className="sw-spin" aria-hidden="true" /> };
export const spinner = (busy) => (busy ? SPINNER : false);
