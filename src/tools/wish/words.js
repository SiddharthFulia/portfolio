// What the card on the plan makes of a sentence: a name and a picture.
import {
  AlarmClock, BookOpen, CalendarDays, Car, ChefHat, CloudSun, GraduationCap, HeartPulse, House, Image, Languages,
  Map, Mic, Music, PawPrint, PenLine, PencilRuler, Puzzle, ShoppingCart, Sprout, Users, Wallet,
} from "lucide-react";
import { SHELF_ICONS, iconOf } from "../icons";

const START = [
  /^(hi|hello|hey|please)\b[\s,.!]*/i,
  /^(i|we)(['’]d| would| really)*\s+(like|love|want|need|miss|wish for|am missing|am looking for|are missing)\s+(to have\s+)?/i,
  /^(can|could|would) you (please )?/i,
  /^(make|build|add|create)\s+(me\s+)?(?=((an?|some|the)\s+)?(\w+\s+)?(tool|app|page|something)\b)/i,
  /^((an?|some|the|one)\s+)?(tool|something|app|page|thing|way)\s+((that|which)(\s+(can|could|would|will))?|to|for|where i can)\s+/i,
  /^to\s+/i,
];
const LOOSE = /^(an?|the|my|your|our|of|to|in|into|for|and|or|with|from|that|which|on|at|is|are|it|its|so|can|by|as|i|me|how|when|where)$/i;

/** "I need a tool that turns my handwriting into text, please" -> "Turns my handwriting into text" */
export function nameOf(text, most = 30) {
  const rest = START.reduce((s, part) => s.replace(part, ""), text.trim());
  const words = rest.split(/[.,;:!?\n]|\s(?:so|because|before|when|if|and then)\s/i)[0].split(/\s+/).filter(Boolean).slice(0, 6);
  while (words.length > 1 && (words.join(" ").length > most || LOOSE.test(words.at(-1)))) words.pop();
  const name = words.join(" ").slice(0, most);
  return name && name[0].toUpperCase() + name.slice(1);
}

// Everyday things that no tool here is about, and words that say more than the tool they would find.
const THINGS = [
  [/\b(handwrit|diary|sign(ature)?s?\b|letters?\b|essay|poem)/i, PenLine],
  [/\b(recipe|cook|bak(e|ing)|food|meal|dinner|lunch|kitchen|calorie|mushroom)/i, ChefHat],
  [/\b(plants?\b|garden|flower|seeds?\b|tree)/i, Sprout],
  [/\b(song|music|chord|guitar|piano|drum|melod|choir)/i, Music],
  [/\b(timer|alarm|remind|clock|stopwatch)/i, AlarmClock],
  [/\b(game|chess|crossword|puzzle|quiz|bingo|sudoku)/i, Puzzle],
  [/\b(wedding|guests?\b|seating|party|team|friends|family|class list)/i, Users],
  [/\b(calendar|schedule|appointment|holiday|shifts?\b|rota|bins?\b)/i, CalendarDays],
  [/\b(maps?\b|route|travel|trip|hik(e|ing)|walk)/i, Map],
  [/\b(shopping|groceries|shop\b|buy)/i, ShoppingCart],
  [/\b(budget|rent\b|salary|savings?|money|bank)/i, Wallet],
  [/\b(translat|languages?\b|german|french|spanish|hindi)/i, Languages],
  [/\b(sleep|heart|workout|exercise|medicine|health|running)/i, HeartPulse],
  [/\b(weather|rain|sun(rise|set)?\b|horoscope|moon|stars?\b)/i, CloudSun],
  [/\b(house|flat\b|room|furniture|floor plan|apartment)/i, House],
  [/\b(school|homework|exam|learn|study|teach)/i, GraduationCap],
  [/\b(books?\b|novel|reading list|library)/i, BookOpen],
  [/\b(cars?\b|bikes?\b|driving|fuel|parking)/i, Car],
  [/\b(dogs?\b|cats?\b|pets?\b|animal|birds?\b)/i, PawPrint],
  [/\b(voice|speak|speech|dictat|podcast)/i, Mic],
  [/\b(photos?\b|pictures?\b)/i, Image],
];

/** The picture for a sentence: the thing it names, else the tool it comes closest to, else the shelf. `match` is from matchWish. */
export function pictureOf(text, shelf, match) {
  const [thing] = THINGS.map(([re, Icon]) => [text.search(re), Icon]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]);
  if (thing) return thing[1];
  const near = match.does[0] ?? (shelf ? null : match.nearest);
  return near ? iconOf(near) : SHELF_ICONS[shelf] ?? (text.trim().length > 3 ? PencilRuler : null);
}
