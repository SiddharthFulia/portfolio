// What HTTP headers say, one line each. Names in lower case.
export const HEADERS = Object.fromEntries(`accept|Which kinds of content the browser likes best
accept-encoding|Which compressions the browser can read
accept-language|Which languages the visitor prefers
accept-ranges|Whether parts of the file can be asked for, which films and resumed downloads need
access-control-allow-credentials|Whether cookies may go along when another site asks
access-control-allow-headers|Which own headers another site may send
access-control-allow-methods|Which methods another site may use
access-control-allow-origin|Which other site may read this answer
access-control-expose-headers|Which headers a script of another site may read
access-control-max-age|How many seconds the browser may remember the answer to its question before
access-control-request-headers|Sent before the real request: the headers it will have
access-control-request-method|Sent before the real request: the method it will use
age|How many seconds the answer has already spent in a cache
allow|Which methods this address knows
alt-svc|Where the same thing can be had with a newer protocol, mostly HTTP/3
authorization|The proof of who is asking. Never share it
cache-control|Who may keep a copy, and for how long
cf-cache-status|Whether the cache of Cloudflare had it
cf-ray|The number Cloudflare gave this request
clear-site-data|Tells the browser to delete what it keeps for this site
connection|Whether the line stays open for the next request
content-disposition|Whether to show the content or to save it, and under which name
content-encoding|How the content is compressed
content-language|The language the content is written in
content-length|The size of the content in bytes
content-location|The address of exactly this version
content-range|Which part of the file this is
content-security-policy|Where scripts, styles and pictures may come from
content-security-policy-report-only|A policy that only reports and blocks nothing
content-type|What the content is, and in which character set
cookie|The cookies the browser sends along. They can hold a login, so never share them
cross-origin-embedder-policy|Loads only things of other sites that agree to it
cross-origin-opener-policy|Cuts the tie to windows of other sites
cross-origin-resource-policy|Which sites may use this file
date|When the server made the answer
dnt|An old wish not to be tracked
etag|A mark for this version, so the browser can ask whether it changed
expect|What the server should confirm before the content is sent
expires|Until when a copy is fresh. Cache-Control wins over it
forwarded|Who asked before the servers in between
from|A mail address of whoever runs the program
host|Which site is meant, since many share one machine
if-match|Do it only when the version is still this one
if-modified-since|Send it only when it changed since then
if-none-match|Send it only when it is no longer this version
if-range|Send a part only when the version is still this one
if-unmodified-since|Do it only when it has not changed since then
keep-alive|How long the line stays open
last-modified|When the content was changed last
link|Files that belong to it, often loaded early
location|Where to go instead
max-forwards|How many servers may pass it on
nel|Where the browser reports network errors
origin|The site the request comes from
permissions-policy|Which features, such as the camera, the page may use
pragma|An old way to say no-cache
priority|How urgent this file is
proxy-authenticate|How to sign in to the server in between
range|Which part of the file is wanted
referer|The page the visitor came from. It is spelled with a mistake since 1996
referrer-policy|How much of its address a page tells the next one
refresh|Loads again or moves on after some seconds
report-to|Where the browser sends its reports
reporting-endpoints|Where the browser sends its reports
retry-after|When to try again
sec-ch-ua|The browser and its version, in the new short form
sec-ch-ua-mobile|Whether it is a phone, in the new short form
sec-ch-ua-platform|The system, in the new short form
sec-fetch-dest|What the answer is for: a page, a picture, a script
sec-fetch-mode|How it was asked for
sec-fetch-site|Whether the request comes from the same site
sec-fetch-user|Whether somebody clicked
sec-websocket-accept|The answer that opens a WebSocket
sec-websocket-key|A random value that opens a WebSocket
server|The program that answers. Better without its version
server-timing|How long the parts of the work took
set-cookie|Gives the browser a cookie to keep
strict-transport-security|The browser uses only https for this site from now on
te|Which ways of sending in pieces are fine
timing-allow-origin|Which sites may read exact loading times
trailer|Headers that follow after the content
transfer-encoding|How the content is sent, mostly in pieces
upgrade|Which protocol to switch to
upgrade-insecure-requests|The browser would rather have https
user-agent|The browser and the system of the visitor
vary|Which request headers change the answer, so caches keep them apart
via|The servers in between
www-authenticate|How to sign in
x-cache|Whether a cache had it
x-content-type-options|nosniff keeps the browser from guessing the kind of a file
x-dns-prefetch-control|Whether names of links are looked up early
x-forwarded-for|The address of the visitor, told by the server in front
x-forwarded-host|The site that was asked for, told by the server in front
x-forwarded-proto|http or https, told by the server in front
x-frame-options|Whether other sites may show the page in a frame
x-powered-by|The software behind it. Better left out
x-ratelimit-limit|How many requests are allowed
x-ratelimit-remaining|How many requests are left
x-ratelimit-reset|When the count starts again
x-request-id|A number to find this request in the log
x-robots-tag|What search engines may do with it
x-xss-protection|An old filter that browsers dropped. Leave it out`.split("\n").map((l) => l.split("|")));
