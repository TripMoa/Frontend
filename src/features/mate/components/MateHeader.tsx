import { ActionPromptModal } from "../../../shared/components";
import { useAccessGuard } from "../../../shared/hooks";
import { useUserProfile } from "../../user/hooks";

interface MateHeaderProps {
  onWriteClick: () => void;
  onMySentClick: () => void;
  onReceivedClick: () => void;
  mySentCount: number;
  receivedPendingCount: number;
  onChatListClick: () => void;
  unreadChatCount?: number;
}

export function MateHeader({ 
  onWriteClick, 
  onMySentClick, 
  onReceivedClick, 
  mySentCount, 
  receivedPendingCount,
}: MateHeaderProps){

  const { profile } = useUserProfile();

  const {
    showLoginModal,
    showAdultModal,
    showUnderageModal,
    closeLoginModal,
    closeAdultModal,
    closeUnderageModal,
    moveToLogin,
    moveToMypageForVerification,
    requireLogin,
    requireAdultVerified,
  } = useAccessGuard(profile);

  const handleWriteClick = () => {
    if (requireAdultVerified()) onWriteClick();
  };

  const handleMySentClick = () => {
    if (requireLogin()) onMySentClick();
  };

  const handleReceivedClick = () => {
    if (requireLogin()) onReceivedClick();
  };

  return (
    <>
    <div className="mate-ph">
      <div className="mate-ph__text">
        <h1 className="mate-ph__title">동행 찾기</h1>
        <p className="mate-ph__desc">여행 일정이 맞는 동행을 찾아보세요 · 만 19세 이상 성인 인증 필요</p>
      </div>

      <div className="mate-ph__actions">
        <span className="mate-badge-wrap">
          <button
            type="button"
            className="mate-bt"
            onClick={handleMySentClick}
            aria-label={mySentCount > 0 ? `보낸 신청 ${mySentCount}개` : undefined}
          >
            내가 보낸 신청
          </button>
          {mySentCount > 0 && <span className="mate-count mate-count--info" aria-hidden="true">{mySentCount}</span>}
        </span>
        <span className="mate-badge-wrap">
          <button
            type="button"
            className="mate-bt"
            onClick={handleReceivedClick}
            aria-label={receivedPendingCount > 0 ? `받은 신청 중 대기 ${receivedPendingCount}개` : undefined}
          >
            받은 신청
          </button>
          {receivedPendingCount > 0 && <span className="mate-count" aria-hidden="true">{receivedPendingCount}</span>}
        </span>
        <button type="button" className="mate-bt mate-bt--r" onClick={handleWriteClick}>
          글쓰기
        </button>
      </div>
    </div>

    <ActionPromptModal
      open={showLoginModal}
      title="로그인이 필요합니다"
      headline="로그인 후 이용할 수 있어요"
      description="이 기능은 로그인 후 이용할 수 있습니다"
      cancelText="취소"
      confirmText="로그인"
      onClose={closeLoginModal}
      onConfirm={moveToLogin}
    />

    <ActionPromptModal
      open={showAdultModal}
      title="프로필 설정이 필요합니다"
      headline="프로필을 먼저 완성해 주세요"
      description="성인 인증이 필요한 서비스입니다."
      cancelText="닫기"
      confirmText="프로필 설정하기"
      onClose={closeAdultModal}
      onConfirm={moveToMypageForVerification}
    />

    <ActionPromptModal
      open={showUnderageModal}
      title="이용할 수 없습니다"
      headline="연령 제한 서비스예요"
      description="만 19세 이상만 이용할 수 있는 서비스입니다."
      cancelText="닫기"
      confirmText="확인"
      onClose={closeUnderageModal}
      onConfirm={closeUnderageModal}
    />
    
    </>
  );
}