// social: what is on this shelf of /tools. Fields are explained in ../registry.js.
export default [
  // ── Sizes ──
  { slug: "image-sizes", name: "Social media image sizes", about: "Every size of post, story and banner, with your own picture cut to it.", kit: "social/sizes", words: "dimensions instagram facebook x twitter youtube linkedin tiktok pinterest resize crop cover header", takes: ["image"], star: true, short: "Post sizes" },
  { slug: "story-safe-zones", name: "Safe zones of stories and reels", about: "What the buttons of an app cover of a story, a reel or a pin.", kit: "social/sizes", words: "instagram facebook pinterest tiktok shorts margin overlay template guide", takes: ["image"] },
  { slug: "grid-planner", name: "Plan your profile grid", about: "See your next pictures next to each other before you post them.", kit: "social/grid", words: "instagram feed preview layout order arrange", takes: ["image"] },
  // ── Pictures from words ──
  { slug: "quote-picture", name: "Quote as a picture", about: "Words set beautifully on a colour or a photo, ready to post.", kit: "social/quote", words: "quote maker card image text saying poster generator", takes: ["image"], star: true, short: "Quote" },
  { slug: "carousel-maker", name: "Carousel maker", about: "One text becomes slides to swipe through, as pictures or as a PDF.", kit: "social/quote", words: "slides swipe post linkedin instagram document pdf", star: true, short: "Carousel" },
  { slug: "countdown-picture", name: "Countdown picture", about: "How many days are left, as one picture or one for each day.", kit: "social/moments", words: "days left until launch event story date" },
  { slug: "poll-picture", name: "Poll picture", about: "A question with its answers, and later the result as bars.", kit: "social/moments", words: "vote survey question results chart image" },
  { slug: "thumbnail-maker", name: "Thumbnail maker", about: "Large words on a frame of your video, checked at the size of a list.", kit: "social/thumb", words: "youtube video cover title image", takes: ["image"] },
  { slug: "profile-ring", name: "Ring around a profile picture", about: "A coloured ring with a few words, and how it looks when it is small.", kit: "social/thumb", words: "avatar frame border circle badge open to work", takes: ["image"] },
  // ── Words for posts ──
  { slug: "post-counter", name: "Post length checker", about: "Does it fit? Your text against the limits of X, Instagram, YouTube and more.", kit: "social/posts", words: "character limit twitter x instagram caption threads bluesky mastodon linkedin sms counter", takes: ["text"], star: true, short: "Post length" },
  { slug: "thread-maker", name: "Thread maker", about: "Cuts a long text into numbered posts that end where a sentence ends.", kit: "social/posts", words: "split twitter x threads bluesky mastodon tweetstorm posts", takes: ["text"] },
  { slug: "caption-breaks", name: "Line breaks in captions", about: "Keeps the empty lines of a caption, and shows what is seen before more.", kit: "social/posts", words: "instagram space blank line paragraph caption spacing" },
  { slug: "hashtag-cleaner", name: "Hashtag cleaner", about: "Mends and tidies a pile of hashtags, without doubles.", kit: "social/posts", words: "tags instagram remove duplicates sort generator" },
  { slug: "bio-maker", name: "Bio with line breaks", about: "Your profile text in neat lines, counted for each network.", kit: "social/posts", words: "instagram bio profile about center symbols x bluesky" },
  { slug: "emoji-picker", name: "Emoji picker", about: "Find any emoji by a word, choose a skin tone and copy it.", kit: "social/emoji", words: "emojis copy paste smiley search keyboard symbols", star: true, short: "Emojis" },
  // ── Names and links ──
  { slug: "username-check", name: "Username checker", about: "Is a name allowed on every network? With ideas that fit them all.", kit: "social/names", words: "handle rules valid length instagram youtube tiktok nickname" },
  { slug: "link-in-bio", name: "Link in bio page", about: "One small page with all your links, saved as a file that is yours.", kit: "social/linkpage", words: "landing page links profile html instagram", star: true, short: "Link page" },
  { slug: "chat-link", name: "WhatsApp link generator", about: "A link that opens a chat, a text message or an email with your words in it.", kit: "social/links", words: "click to chat wa.me telegram sms mailto qr message" },
  { slug: "share-links", name: "Share buttons without scripts", about: "Plain links that share your page, and the code for them.", kit: "social/links", words: "social share link facebook linkedin x html intent" },
  { slug: "campaign-link", name: "UTM link builder", about: "Links that tell your statistics where a visit came from.", kit: "social/links", words: "campaign url google analytics tracking source medium" },
  // ── Planning and numbers ──
  { slug: "posting-plan", name: "Posting plan", about: "A calendar for your posts, also as a table or in your own calendar.", kit: "social/plan", words: "content calendar schedule planner social media ics csv" },
  { slug: "video-chapters", name: "Video chapters", about: "Checks the times and names of chapters the way YouTube does.", kit: "social/chapters#chapters", words: "youtube timestamps description check" },
  { slug: "engagement-rate", name: "Engagement rate", about: "How many of those who could react did, for one post or many.", kit: "social/rates", words: "calculator likes comments followers reach instagram" },
  { slug: "ad-cost", name: "CPM, CPC and CTR", about: "What views, clicks and sales of an advert cost, or what a budget buys.", kit: "social/rates", words: "ad cost calculator cpa roas conversion budget advertising" },
  { slug: "giveaway-winner", name: "Giveaway winner", about: "Draws winners from names or comments by chance, with a record to publish.", kit: "social/draw", words: "raffle random comment picker contest lottery instagram" },
];
