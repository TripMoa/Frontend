// src/features/user/pages/NoticePage.tsx

import { Bell, Megaphone } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "../styles/UserSetting.module.css";

export default function NoticePage() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    navigate(location.state?.returnTo ?? "/setting", {
      replace: true,
      state: {
        activeTab: location.state?.activeTab ?? "계정 및 설정",
        closeTo: location.state?.closeTo ?? "/",
      },
    });
  };

  return (
    <div className="tm-page tm-page--narrow">
      <div className="tm-page-head">
        <div className="tm-page-head__text">
          <button
            type="button"
            className="tm-btn tm-btn--ghost tm-btn--sm tm-page-head__back"
            onClick={handleBack}
          >
            ‹ 마이페이지
          </button>
          <h1 className="tm-page-head__title">공지사항</h1>
          <p className="tm-page-head__desc">TripMoa의 서비스 소식과 운영 안내를 확인할 수 있는 공간입니다.</p>
        </div>
      </div>

      <section>
        <div className="tm-empty">
          <span className="tm-empty__icon" aria-hidden="true">
            <Bell size={28} className="tm-ico" />
          </span>
          <div className="tm-empty__title">공지사항 준비 중</div>
          <div className={styles.keepAll}>
            현재 TripMoa 공지사항 기능을 정리하고 있습니다. 서비스 업데이트, 점검 일정,
            주요 변경사항을 이곳에서 가장 먼저 안내드릴 예정입니다.
          </div>
        </div>

        <ul className="tm-list">
          <li className="tm-list__item">
            <Megaphone size={18} aria-hidden="true" />
            <span className="tm-list__title">서비스 점검 및 업데이트 안내 제공 예정</span>
          </li>
          <li className="tm-list__item">
            <Bell size={18} aria-hidden="true" />
            <span className="tm-list__title">주요 기능 변경 및 운영 정책 공지 예정</span>
          </li>
        </ul>
      </section>
    </div>
  );
}
