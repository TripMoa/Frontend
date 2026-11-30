// shared/components/AvatarGlyph.tsx
//
// 프로필 아바타 값(이모지 문자열)을 아이콘으로 그린다. 글자 크기(1em)를 따라가므로 부모의 font-size 로 크기를 정한다.

import { User } from "lucide-react";
import { AVATAR_ICONS } from "../hooks/avatar";

export function AvatarGlyph({ value }: { value?: string | null }) {
  const Icon = (value && AVATAR_ICONS[value]) || User;
  return <Icon size="1em" className="tm-ico" aria-hidden="true" />;
}
