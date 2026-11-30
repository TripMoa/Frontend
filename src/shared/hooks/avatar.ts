// shared/hooks/avatar.ts
import {
  Backpack, Bike, Camera, Clapperboard, Clover, Crown, Drama, Dumbbell, Flag,
  Flame, Flower, Flower2, Gamepad2, Gem, Globe, Guitar, Heart, Leaf, Map, Medal,
  Moon, Music, Palette, PartyPopper, Plane, Rainbow, Smile, Snowflake, Sparkles,
  Sprout, Star, StarHalf, Sun, Target, Tent, Timer, Trees, Trophy, Volleyball, Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// 프로필 아바타 값(서버에 저장된 이모지 문자열) → 화면에 그리는 아이콘.
// 저장된 값은 그대로 두고, 화면에서만 아이콘으로 바꿔 보여 준다. 목록에 없는 값은 기본 사람 아이콘.
export const AVATAR_ICONS: Record<string, LucideIcon> = {
  "😊": Smile,
  "🎉": PartyPopper,
  "✈️": Plane,
  "🌍": Globe,
  "📸": Camera,
  "🎒": Backpack,
  "🗺️": Map,
  "🌟": Star,
  "🎨": Palette,
  "🎭": Drama,
  "🎪": Tent,
  "🎯": Target,
  "🎸": Guitar,
  "🎺": Music,
  "🎬": Clapperboard,
  "🎮": Gamepad2,
  "⚽": Trophy,
  "🏀": Medal,
  "🎾": Dumbbell,
  "🏐": Volleyball,
  "🏈": Bike,
  "⚾": Flag,
  "🥎": Timer,
  "🏉": Crown,
  "🌸": Flower,
  "🌺": Flower2,
  "🌻": Sprout,
  "🌷": Leaf,
  "🌹": Heart,
  "🌼": Sparkles,
  "🌿": Trees,
  "🍀": Clover,
  "⭐": StarHalf,
  "🌙": Moon,
  "☀️": Sun,
  "🌈": Rainbow,
  "⚡": Zap,
  "❄️": Snowflake,
  "🔥": Flame,
  "💎": Gem,
};

export function getApplicantAvatar(
  profileImage: string | null,
  avatarEmoji: string | null
): { type: "image"; src: string } | { type: "emoji"; value: string } {
  if (profileImage) return { type: "image", src: profileImage };
  if (avatarEmoji) return { type: "emoji", value: avatarEmoji };
  return { type: "emoji", value: "" };
}
