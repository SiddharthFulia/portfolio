// The mails that visitors send me from the site: the contact form and the
// wishes on /tools. EmailJS delivers them straight from the browser, with one
// template that needs all six fields.
import emailjs from "@emailjs/browser";

export const EMAIL = "siddharthfulia7@gmail.com";

const SERVICE = import.meta.env.VITE_APP_EMAILJS_SERVICE_ID;
const TEMPLATE = import.meta.env.VITE_APP_EMAILJS_TEMPLATE_ID;
const KEY = import.meta.env.VITE_APP_EMAILJS_PUBLIC_KEY;

/** False in a build without the keys, such as a local one. */
export const canMail = !!(SERVICE && TEMPLATE && KEY);

/** Resolves when EmailJS has taken the mail. `email` is where my answer goes, so it has to be a real address. */
export const sendMail = async ({ name, email, message }) => emailjs.send(SERVICE, TEMPLATE, {
  from_name: name,
  from_email: email,
  to_name: "Siddharth",
  to_email: EMAIL,
  message,
  time: new Date().toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" }),
}, KEY);

/** The same mail for the visitor's own mail program. */
export const mailto = (subject, body) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, "\r\n"))}`;
