// The picture of every tool and of every shelf.
import { AtSign, BriefcaseBusiness, Calculator, Clapperboard, CodeXml, FileText, Image, Palette, ShieldCheck, Table2, Type } from "lucide-react";
import business from "./business";
import code from "./code";
import data from "./data";
import design from "./design";
import image from "./image";
import math from "./math";
import media from "./media";
import pdf from "./pdf";
import privacy from "./privacy";
import social from "./social";
import text from "./text";

export const SHELF_ICONS = { image: Image, pdf: FileText, media: Clapperboard, text: Type, social: AtSign, data: Table2, code: CodeXml, design: Palette, privacy: ShieldCheck, math: Calculator, business: BriefcaseBusiness };
const ICONS = { ...image, ...pdf, ...media, ...text, ...social, ...data, ...code, ...design, ...privacy, ...math, ...business };

export const iconOf = (tool) => ICONS[tool.slug] ?? SHELF_ICONS[tool.cat];
