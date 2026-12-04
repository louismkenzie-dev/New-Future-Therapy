import {
  Activity, Anchor, ArrowUpDown, BatteryLow, BookOpenText, Bot, Brain, CalendarClock, Coffee,
  Compass, Ear, Eye, EyeOff, Flame, Footprints, Globe, HandHeart, Heart, HeartHandshake,
  Hourglass, House, Leaf, Lightbulb, Lock, MessageCircle, MessagesSquare, Milestone, Mountain,
  Music, NotebookPen, PauseCircle, PenLine, Pill, RefreshCw, Route, Scale, Search, Shield,
  ShieldAlert, ShieldCheck, Smartphone, Smile, Snowflake, Sparkles, Sprout, Stethoscope, Sun,
  TreeDeciduous, TrendingUp, Tv, Users, Wallet, Wind, Zap,
  type LucideIcon,
} from "lucide-react-native";

/* The lucide icons course content may name. Mirrors the website's
   src/components/course/blocks/courseIcons.ts: add a name in both places. */
const COURSE_ICONS: Record<string, LucideIcon> = {
  "book-open-text": BookOpenText, "calendar-clock": CalendarClock, compass: Compass, ear: Ear,
  eye: Eye, flame: Flame, "hand-heart": HandHeart, heart: Heart,
  "heart-handshake": HeartHandshake, hourglass: Hourglass, leaf: Leaf, lightbulb: Lightbulb,
  lock: Lock, "message-circle": MessageCircle, "messages-square": MessagesSquare,
  milestone: Milestone, mountain: Mountain, "pause-circle": PauseCircle, "pen-line": PenLine,
  "refresh-cw": RefreshCw, route: Route, search: Search, shield: Shield,
  "shield-alert": ShieldAlert, "shield-check": ShieldCheck, sparkles: Sparkles, sprout: Sprout,
  sun: Sun, "tree-deciduous": TreeDeciduous, "trending-up": TrendingUp, users: Users, wind: Wind,
  activity: Activity, anchor: Anchor, "arrow-up-down": ArrowUpDown, "battery-low": BatteryLow,
  bot: Bot, brain: Brain, coffee: Coffee, footprints: Footprints, house: House, music: Music,
  "notebook-pen": NotebookPen, smile: Smile, snowflake: Snowflake, zap: Zap, "eye-off": EyeOff,
  scale: Scale, smartphone: Smartphone, wallet: Wallet, globe: Globe, pill: Pill,
  stethoscope: Stethoscope, tv: Tv,
};

export function courseIcon(name?: string): LucideIcon {
  return (name && COURSE_ICONS[name]) || Leaf;
}
