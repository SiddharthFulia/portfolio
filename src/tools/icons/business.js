// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  AlarmClockCheck, Award, BadgePercent, Barcode, BriefcaseBusiness, CalendarClock, ChartSpline, CirclePercent, Contact, Crosshair, DoorOpen, FileText, FlaskConical, Fuel, Gem, HandCoins, Handshake,
  ChartGantt, CircleDollarSign, ClipboardClock, Columns3, Funnel, Grid2x2, Grid2x2Check, LayoutPanelLeft, Network, Scale, Split,
  Hourglass, IdCard, Layers, Mail, PackageCheck, PackageSearch, PiggyBank, ReceiptText, ScrollText, ShoppingCart, SignatureIcon, Tags, Ticket, TrendingDown, TrendingUp, Undo2, UserRound, WalletCards,
} from "lucide-react";

export default {
  "make-invoice": FileText, "make-receipt": ReceiptText, "make-quote": ScrollText, "purchase-order": ShoppingCart, "delivery-note": PackageCheck, "credit-note": Undo2, "pay-statement": HandCoins,
  "business-card": IdCard, "write-letter": Mail, "make-certificate": Award, "name-badges": Contact, "label-sheet": Ticket, "price-tags": Tags, "door-sign": DoorOpen, "barcode-generator": Barcode, "email-signature": SignatureIcon, "simple-agreement": Handshake,
  "margin-and-markup": CirclePercent, "discounts-in-a-row": BadgePercent, "commission-calculator": WalletCards, "quantity-prices": Layers, "freelance-rate": Hourglass, "project-price": BriefcaseBusiness,
  "break-even": Crosshair, "runway-calculator": Fuel, "growth-rate": TrendingUp, "customer-value": Gem, "mrr-forecast": ChartSpline, "ab-test": FlaskConical, "return-on-investment": PiggyBank,
  "reorder-point": PackageSearch, "depreciation-calculator": TrendingDown, "employee-cost": UserRound, "payment-terms": CalendarClock, "late-payment-interest": AlarmClockCheck,
  "swot-analysis": Grid2x2, "business-model-canvas": LayoutPanelLeft, "sales-funnel": Funnel, "org-chart": Network, "mind-map": Split, "gantt-chart": ChartGantt, "task-board": Columns3, "priority-board": Grid2x2Check, "decision-matrix": Scale, "time-sheet": ClipboardClock, "meeting-cost": CircleDollarSign,
};
