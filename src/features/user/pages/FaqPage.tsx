// src/features/user/pages/FaqPage.tsx

import { CircleHelp } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "../styles/UserSetting.module.css";

const FAQ_PREVIEW = [
  {
    question: "성인 인증은 어떻게 진행하나요?",
    answer: "생년월일 등록 후 계정 및 설정 탭에서 인증을 진행할 수 있습니다.",
  },
  {
    question: "회원 탈퇴 시 여행 데이터도 함께 삭제되나요?",
    answer:
      "현재는 프로필 정보만 삭제되며, 일부 여행 데이터는 별도로 보관될 수 있습니다.",
  },
  {
    question: "문의는 어디로 하면 되나요?",
    answer:
      "카카오톡 1:1 문의를 통해 문의 내용을 남겨주시면 순차적으로 답변드립니다.",
  },
];

export default function FaqPage() {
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
          <h1 className="tm-page-head__title">자주 묻는 질문</h1>
          <p className="tm-page-head__desc">자주 묻는 질문을 한 화면에서 빠르게 확인할 수 있도록 준비 중입니다.</p>
        </div>
      </div>

      <section>
        <div className="tm-empty">
          <span className="tm-empty__icon" aria-hidden="true">
            <CircleHelp size={28} className="tm-ico" />
          </span>
          <div className="tm-empty__title">자주 묻는 질문 준비 중</div>
          <div className={styles.keepAll}>
            계정, 인증, 문의, 이용 방법과 관련한 자주 묻는 질문을 보기 쉽게 정리해 제공할
            예정입니다.
          </div>
        </div>

        <div>
          {FAQ_PREVIEW.map((item) => (
            <details key={item.question} className="tm-accordion">
              <summary>
                <span>{item.question}</span>
              </summary>
              <div className="tm-accordion__body">{item.answer}</div>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
