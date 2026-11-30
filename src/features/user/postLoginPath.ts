// src/features/user/postLoginPath.ts
//
// 로그인이 필요한 페이지에서 로그인 화면으로 넘어온 사용자의 "원래 가려던 경로"를 로그인 이후까지 들고 간다.
// 소셜 로그인은 페이지 전체가 이동하므로 라우터 state는 사라지고, 같은 탭에서는 sessionStorage가 남는다.
// (초대 링크 복귀는 invite/inviteStorage 가 따로 맡는다)

const KEY = "tripmoa_post_login_path";
const MAX_AGE_MS = 10 * 60 * 1000;
const MAX_LENGTH = 500;

// 앱 안의 경로만 허용 (외부 주소·프로토콜 상대 주소·로그인 관련 화면으로는 보내지 않는다)
export const isSafeAppPath = (path: string | undefined | null): path is string => {
  if (!path || path.length > MAX_LENGTH) return false;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
  if (path === "/login" || path.startsWith("/login?") || path.startsWith("/oauth2")) return false;
  return true;
};

export const savePostLoginPath = (path: string) => {
  if (!isSafeAppPath(path)) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // 저장소를 못 쓰는 환경이면 로그인 후 홈으로 이동한다
  }
};

export const clearPostLoginPath = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // 무시
  }
};

// 읽으면서 지운다 (한 번만 사용)
export const takePostLoginPath = (): string | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as { path?: string; at?: number };
    if (!isSafeAppPath(parsed.path)) return null;
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > MAX_AGE_MS) return null;
    return parsed.path;
  } catch {
    return null;
  }
};
