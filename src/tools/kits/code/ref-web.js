// Reference lists about the web: answers of a server, types of files, ports.
// code|name|what it means|what to do. A line that starts with # begins a group.
const read = (text) => { let group = ""; return text.trim().split("\n").flatMap((l) => { if (l.startsWith("# ")) { group = l.slice(2); return []; } const [code, name, about, more] = l.split("|"); return [{ code, name, about, more, group }]; }); };

// IANA registry of HTTP status codes, names from RFC 9110
export const STATUS = read(`# 1xx Wait
100|Continue|Send the rest of the request.|Clients and servers settle this among themselves.
101|Switching Protocols|From here on it is another protocol, mostly WebSocket.|Good news when you open a WebSocket.
102|Processing|Still working on it. From WebDAV and no longer used.|Nothing to do.
103|Early Hints|The answer is not ready, but these files will be needed.|Lets a browser load fonts and styles sooner.
# 2xx Done
200|OK|It worked and here is the answer.|Nothing to do. This is the usual one.
201|Created|Something new exists now. Location says where.|Answer a POST that makes something with it.
202|Accepted|Taken in, but done later.|Ask again later whether it is finished.
203|Non-Authoritative Information|A server in between changed the answer.|Rare. Look at proxies when the content looks odd.
204|No Content|It worked and there is nothing to send.|Good for DELETE and for saving. Don't try to read JSON from it.
205|Reset Content|It worked. Empty the form.|Rare.
206|Partial Content|Only the part that was asked for.|Films and resumed downloads work this way.
207|Multi-Status|Several results in one answer, from WebDAV.|Read the state of each one in the body.
208|Already Reported|Was in this list already, from WebDAV.|Rare.
226|IM Used|Only the difference to the copy you have.|Rare.
# 3xx Look elsewhere
300|Multiple Choices|There are several versions to choose from.|Rare.
301|Moved Permanently|It lives at the address in Location now, for good.|Change your links. A POST may turn into a GET, 308 keeps it.
302|Found|It is at another address for the moment.|Use 303 after a form, or 307 to keep the method.
303|See Other|Get the result from that address with GET.|The right answer after a form was sent.
304|Not Modified|Your copy is still good.|Nothing to do. It saves the download.
305|Use Proxy|No longer used, it was not safe.|Don't send it.
307|Temporary Redirect|Elsewhere for now, with the same method and body.|For a POST that should stay a POST.
308|Permanent Redirect|Elsewhere for good, with the same method and body.|As 301, but a POST stays a POST.
# 4xx The request is wrong
400|Bad Request|The server can't read the request.|Check JSON, missing fields and odd signs in the address.
401|Unauthorized|You are not signed in, or the token is no longer valid.|Send Authorization, or sign in again.
402|Payment Required|Meant for paying. Some services send it when the account is empty.|Look at the plan or the credit.
403|Forbidden|The server knows who you are, and you may not.|Check rights, scopes and firewalls. Signing in again does not help.
404|Not Found|Nothing is at this address.|Look for typos, small and capital letters and the slash at the end.
405|Method Not Allowed|The address is right, the method is not. Allow lists the good ones.|Did you send GET instead of POST?
406|Not Acceptable|There is no version in the format or language you asked for.|Check the header Accept.
407|Proxy Authentication Required|The proxy wants a name and a password.|Sign in to the proxy.
408|Request Timeout|The request came too slowly.|Send it again.
409|Conflict|It does not fit what is there now, such as a name that is taken.|Load the newest state, then try again.
410|Gone|It was here and is gone for good.|Remove the link. Search engines forget it faster than with 404.
411|Length Required|Content-Length is missing.|Send how long the body is.
412|Precondition Failed|It has changed since you read it, says If-Match.|Load it again, then save.
413|Content Too Large|The body is bigger than the server allows.|Send less, or raise client_max_body_size in nginx.
414|URI Too Long|The address is too long.|Put the data into the body of a POST.
415|Unsupported Media Type|The server does not take this kind of body.|Mostly Content-Type: application/json is missing.
416|Range Not Satisfiable|That part of the file does not exist.|Load the file from the beginning.
417|Expectation Failed|The server can't do what Expect asks for.|Leave the header Expect out.
418|(Unused)|Reserved because of an April joke about a teapot from 1998.|Some sites answer robots with it.
421|Misdirected Request|This server does not look after that domain.|Check the certificate and the names on the server.
422|Unprocessable Content|It can be read, but the values are not right.|The body says which field is wrong.
423|Locked|Somebody else is working on it, from WebDAV.|Wait until it is unlocked.
424|Failed Dependency|A step before this one went wrong, from WebDAV.|Repair the first error.
425|Too Early|The server fears that the request could be sent twice.|Send it again when the connection stands.
426|Upgrade Required|The server wants a newer protocol.|Look into the header Upgrade.
428|Precondition Required|Say which version you are changing.|Send If-Match with the ETag you have.
429|Too Many Requests|You ask too often.|Wait as long as Retry-After says, then longer each time.
431|Request Header Fields Too Large|The headers are too long, mostly because of cookies.|Delete the cookies of this site.
451|Unavailable For Legal Reasons|A law or a court does not allow it to be shown.|Nothing on your side.
# 5xx The server has a problem
500|Internal Server Error|Something broke in the program.|Look into the log of the server at this moment.
501|Not Implemented|The server does not know this method at all.|Check the method.
502|Bad Gateway|The server in front got no proper answer from the program behind it.|Is the program running, and on the port the proxy expects?
503|Service Unavailable|Too much to do, or closed for work.|Try again later. Retry-After says when.
504|Gateway Timeout|The program behind took too long.|Find out what is slow, or give the proxy more time.
505|HTTP Version Not Supported|The server does not speak this version of HTTP.|Rare.
506|Variant Also Negotiates|The server is set up in a circle.|A matter for its owner.
507|Insufficient Storage|No room to save it, from WebDAV.|Make room on the server.
508|Loop Detected|It went round in circles, from WebDAV.|Look for links that point at each other.
510|Not Extended|The request lacks an extension. No longer used.|Rare.
511|Network Authentication Required|First sign in to this Wi-Fi.|Open any page and accept the terms.
# Not in the standard
419|Page Expired|Laravel: the form was open for too long, its token is no longer valid.|Load the page again and send the form once more.
444|No Response|nginx closed the connection and sent nothing. It is only in its log.|Mostly a rule against robots.
499|Client Closed Request|nginx: the visitor left before the answer was there. It is only in its log.|Look for what is slow.
520|Web Server Returned an Unknown Error|Cloudflare: your server sent something odd or nothing at all.|Look into the log of your own server.
521|Web Server Is Down|Cloudflare: your server refuses the connection.|Is it running, and does its firewall let Cloudflare in?
522|Connection Timed Out|Cloudflare: your server does not pick up.|Check the address in the DNS and the firewall.
523|Origin Is Unreachable|Cloudflare: no way leads to your server.|Mostly a wrong address in the DNS.
524|A Timeout Occurred|Cloudflare: connected, but no answer in time.|Do long work in the background and answer at once.
525|SSL Handshake Failed|Cloudflare and your server can't agree on encryption.|Is there a certificate on your server, and port 443 open?
526|Invalid SSL Certificate|Cloudflare does not accept the certificate of your server.|Renew it. One of your own only works in the mode Full.`);

// IANA registry of media types, and what browsers and servers really use
export const MIME = read(`# Pages and code
.html .htm|text/html|A page, with ; charset=utf-8 behind it
.css|text/css|Styles
.js .mjs|text/javascript|JavaScript. application/javascript is the old name
.json|application/json|JSON, always in UTF-8
.jsonld|application/ld+json|Structured data
.map|application/json|Source map
.webmanifest|application/manifest+json|Manifest of a web app
.wasm|application/wasm|WebAssembly. Browsers insist on this type
.py|text/x-python|Python, in use although never registered
.xml|application/xml|XML. text/xml is allowed as well
.xhtml|application/xhtml+xml|A page in strict XML
.rss|application/rss+xml|News feed
.atom|application/atom+xml|News feed
.yaml .yml|application/yaml|YAML, registered since 2024
.toml|application/toml|TOML, registered since 2024
# Texts and documents
.txt .log|text/plain|Plain text
.csv|text/csv|Table with commas
.tsv|text/tab-separated-values|Table with tabs
.md|text/markdown|Markdown
.ics|text/calendar|Dates for a calendar
.vcf|text/vcard|Contacts
.vtt|text/vtt|Subtitles for the web
.pdf|application/pdf|PDF
.rtf|application/rtf|Text with formats
.epub|application/epub+zip|E-book
.docx|application/vnd.openxmlformats-officedocument.wordprocessingml.document|Word
.xlsx|application/vnd.openxmlformats-officedocument.spreadsheetml.sheet|Excel
.pptx|application/vnd.openxmlformats-officedocument.presentationml.presentation|PowerPoint
.doc|application/msword|Word up to 2003
.xls|application/vnd.ms-excel|Excel up to 2003
.ppt|application/vnd.ms-powerpoint|PowerPoint up to 2003
.odt|application/vnd.oasis.opendocument.text|LibreOffice Writer
.ods|application/vnd.oasis.opendocument.spreadsheet|LibreOffice Calc
.odp|application/vnd.oasis.opendocument.presentation|LibreOffice Impress
# Pictures
.jpg .jpeg|image/jpeg|Photos
.png|image/png|Pictures without loss
.webp|image/webp|Smaller than JPG and PNG
.avif|image/avif|Smaller still
.gif|image/gif|Moving pictures
.svg|image/svg+xml|Drawings. With another type browsers don't show them
.ico|image/vnd.microsoft.icon|Icon of a page. image/x-icon works too
.bmp|image/bmp|Windows picture
.tif .tiff|image/tiff|Scans
.heic|image/heic|Photos of iPhones
.jxl|image/jxl|JPEG XL
.apng|image/apng|Moving PNG
# Sound
.mp3|audio/mpeg|MP3
.m4a|audio/mp4|AAC in an MP4 file
.aac|audio/aac|AAC
.ogg .oga|audio/ogg|Ogg with Vorbis or Opus
.opus|audio/ogg|Opus. The codec goes behind it: ; codecs=opus
.wav|audio/wav|WAV, in use although never registered
.flac|audio/flac|FLAC
.weba|audio/webm|Sound in WebM
.mid .midi|audio/midi|MIDI
# Films
.mp4 .m4v|video/mp4|MP4
.webm|video/webm|WebM
.ogv|video/ogg|Ogg
.mov|video/quicktime|QuickTime
.mkv|video/matroska|Matroska
.avi|video/x-msvideo|AVI, in use although never registered
.mpeg .mpg|video/mpeg|MPEG
.ts|video/mp2t|Pieces of a stream. A .ts file can also be TypeScript
.m3u8|application/vnd.apple.mpegurl|List of a stream, HLS
.mpd|application/dash+xml|List of a stream, DASH
# Fonts
.woff2|font/woff2|The one to use on the web
.woff|font/woff|For old browsers
.ttf|font/ttf|TrueType
.otf|font/otf|OpenType
.ttc|font/collection|Several fonts in one file
# Archives and programs
.zip|application/zip|ZIP
.gz|application/gzip|gzip
.tar|application/x-tar|tar, in use although never registered
.7z|application/x-7z-compressed|7-Zip
.rar|application/vnd.rar|RAR
.zst|application/zstd|Zstandard
.jar|application/java-archive|Java
.apk|application/vnd.android.package-archive|Android app
.exe|application/vnd.microsoft.portable-executable|Windows program
.sh|application/x-sh|Shell script
.sql|application/sql|SQL
.bin|application/octet-stream|Unknown bytes. The browser saves them
# In requests, without a file
form|application/x-www-form-urlencoded|A simple form
form with files|multipart/form-data|A form with files. Let the browser write this one, with its boundary
stream|text/event-stream|Server-sent events
problem|application/problem+json|Errors of an API, RFC 9457
patch|application/merge-patch+json|A change to JSON, RFC 7396
patch list|application/json-patch+json|Steps to change JSON, RFC 6902`);

// IANA registry of ports, and what well-known programs use on their own
export const PORTS = read(`# Web
80|HTTP|Pages without encryption. Mostly only sends you on to 443.|TCP
443|HTTPS|Pages with encryption. HTTP/3 uses it over UDP.|TCP, UDP
8080|HTTP, second choice|Proxies, Tomcat and programs that may not use 80.|TCP
8443|HTTPS, second choice|As 8080, encrypted.|TCP
8000|Development|python -m http.server, Django|TCP
3000|Development|Express, Next.js, Rails, Grafana|TCP
4200|Development|Angular|TCP
5000|Development|Flask, ASP.NET. On a Mac AirPlay sits here.|TCP
5173|Development|Vite. 4173 is its preview.|TCP
6006|Development|Storybook, TensorBoard|TCP
8888|Development|Jupyter|TCP
1313|Development|Hugo|TCP
9000|PHP-FPM|Also SonarQube, MinIO and Portainer.|TCP
9229|Node debugger|node --inspect|TCP
# Remote and files
22|SSH|Terminal on another computer, also SFTP, scp and git.|TCP
21|FTP|Files without encryption. 20 is for the data.|TCP
990|FTPS|FTP with TLS from the start.|TCP
23|Telnet|Terminal without encryption. Don't open it.|TCP
3389|RDP|Windows screen from afar. Never open it to the internet.|TCP, UDP
5900|VNC|Screen from afar|TCP
445|SMB|Shared folders of Windows. Never open it to the internet.|TCP
139|NetBIOS|Older way to shared folders|TCP
2049|NFS|Shared folders of Linux|TCP
873|rsync|Copies only what has changed.|TCP
111|rpcbind|Helper of NFS|TCP, UDP
631|IPP, CUPS|Printers|TCP
5985|WinRM|PowerShell from afar. 5986 is encrypted.|TCP
# Mail
25|SMTP|Between mail servers. Home connections are often blocked here.|TCP
587|SMTP, sending|For programs that send mail, with STARTTLS.|TCP
465|SMTPS, sending|The same with TLS from the start.|TCP
143|IMAP|Reading mail, with STARTTLS|TCP
993|IMAPS|Reading mail with TLS from the start|TCP
110|POP3|Fetching mail, without encryption|TCP
995|POP3S|Fetching mail with TLS|TCP
1025|Test mail|MailHog and Mailpit. Their page is on 8025.|TCP
# Databases and queues
5432|PostgreSQL|Database|TCP
3306|MySQL, MariaDB|Database|TCP
1433|SQL Server|Database. 1434 over UDP finds it.|TCP
1521|Oracle|Database|TCP
27017|MongoDB|Database|TCP
6379|Redis, Valkey|Store and cache|TCP
11211|Memcached|Cache|TCP, UDP
9200|Elasticsearch, OpenSearch|Search over HTTP. 9300 is between the servers.|TCP
5601|Kibana|Page for Elasticsearch|TCP
9042|Cassandra|Database|TCP
8123|ClickHouse|Database over HTTP. 9000 is its own protocol.|TCP
7687|Neo4j|Graph database. 7474 is its page.|TCP
5672|RabbitMQ|Queue. 15672 is its page.|TCP
9092|Kafka|Queue|TCP
4222|NATS|Queue|TCP
1883|MQTT|Messages of small devices. 8883 is encrypted.|TCP
2181|ZooKeeper|Helper of Kafka and others|TCP
# Servers and containers
2375|Docker|Control without encryption. Whoever reaches it owns the machine.|TCP
2376|Docker with TLS|Control with certificates|TCP
6443|Kubernetes|Its API|TCP
10250|Kubelet|Kubernetes on each machine|TCP
2379|etcd|Store of Kubernetes. 2380 is between the servers.|TCP
9090|Prometheus|Measurements|TCP
9100|Node exporter|Measurements of a machine. Printers use it too.|TCP
8500|Consul|Finds services|TCP
8200|Vault|Secrets|TCP
2019|Caddy|Its admin API|TCP
# Network
53|DNS|Turns names into addresses.|TCP, UDP
853|DNS over TLS|DNS with encryption|TCP
67|DHCP|Gives out addresses. 68 is the side of the device.|UDP
123|NTP|The right time|UDP
161|SNMP|Asks routers how they are. 162 takes alarms.|UDP
514|Syslog|Logs of other devices|UDP
389|LDAP|List of people and rights. 636 is encrypted.|TCP
88|Kerberos|Signing in at a Windows domain|TCP, UDP
179|BGP|Routers of the internet talk here.|TCP
500|IPsec|VPN. 4500 is for behind a router.|UDP
1194|OpenVPN|VPN|TCP, UDP
51820|WireGuard|VPN|UDP
1080|SOCKS|Proxy|TCP
3128|Squid|Proxy|TCP
5353|mDNS|Finds printers and others in this network.|UDP
1900|SSDP|Finds devices with UPnP.|UDP
5060|SIP|Phone calls. 5061 is encrypted.|TCP, UDP
3478|STUN, TURN|Helps video calls through a router.|TCP, UDP
25565|Minecraft|Java Edition. Bedrock uses 19132 over UDP.|TCP`);
