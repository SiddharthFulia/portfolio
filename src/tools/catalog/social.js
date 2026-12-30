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
];
