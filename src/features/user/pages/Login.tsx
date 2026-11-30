// src/features/user/pages/Login.tsx

import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "../styles/Login.module.css";
import { LoginForm } from "../components/LoginForm";
import { AccountSuspendedNotice } from "../components/AccountSuspendedNotice";
import { ActionPromptModal } from "../../../shared/components/ActionPromptModal";
import { clearPostLoginPath, savePostLoginPath } from "../postLoginPath";
import { useAuth } from "./AuthContext";

const Login: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, authReady } = useAuth();
  const [showSuspendedNotice, setShowSuspendedNotice] = useState(false);
  const [showLoginFailModal, setShowLoginFailModal] = useState(false);
  // 다른 화면에서 라우터 state로 넘겨준 안내 문구 (예: 로그인이 필요한 페이지 접근)
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // 이미 로그인한 사용자가 로그인 화면에 오면 홈으로 보낸다
  // (인증 상태 확인이 끝난 뒤에만 판단 — 확인 전에는 비로그인으로 보이기 때문)
  useEffect(() => {
    if (authReady && isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [authReady, isAuthenticated, navigate]);

  // 처음 들어올 때 1회: 넘어온 state 처리
  useEffect(() => {
    const state = location.state as { from?: string; message?: string } | null;

    // 원래 가려던 경로는 로그인 이후까지 보관, 그냥 들어온 경우엔 예전 기록을 버린다
    if (state?.from) {
      savePostLoginPath(state.from);
    } else {
      clearPostLoginPath();
    }

    if (state?.message) {
      setNoticeMessage(state.message);
    }

    // 새로고침해도 안내가 다시 뜨지 않도록 state 제거
    if (state?.from || state?.message) {
      navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const error = params.get("error");

    if (!error) return;

    if (error === "cancelled") {
      // 취소는 조용히 처리하거나 안내 메시지만
      navigate("/login", { replace: true });
      return;
    }

    if (error === "SUSPENDED") {
      setShowSuspendedNotice(true);
      navigate("/login", { replace: true });
      return;
    }

    setShowLoginFailModal(true);
    navigate("/login", { replace: true });
  }, [location.search, navigate]);

  return (
    <>
      <main className={`tm-grid-bg ${styles.page}`}>
        <section className={styles.card}>
          <span className="tm-logo">TRIPMOA</span>

          {showSuspendedNotice ? (
            <AccountSuspendedNotice
              onBack={() => {
                setShowSuspendedNotice(false);
                navigate("/login", { replace: true });
              }}
            />
          ) : (
            <>
              <h1 className={styles.title}>
                <mark>같이</mark> 떠나볼까요?
              </h1>
              <p className={styles.hint}>소셜 계정으로 간편하게 시작하세요</p>
              <LoginForm />
              <button type="button" className={styles.home} onClick={() => navigate("/")}>
                홈으로 돌아가기
              </button>
            </>
          )}
        </section>
      </main>

      <ActionPromptModal
        open={showLoginFailModal}
        title="로그인 실패"
        headline="로그인에 실패했습니다."
        description="잠시 후 다시 시도해주세요."
        hideCancel
        confirmText="확인"
        onClose={() => setShowLoginFailModal(false)}
        onConfirm={() => setShowLoginFailModal(false)}
      />

      <ActionPromptModal
        open={noticeMessage !== null}
        title="로그인 안내"
        headline={noticeMessage ?? ""}
        description=""
        hideCancel
        confirmText="확인"
        onClose={() => setNoticeMessage(null)}
        onConfirm={() => setNoticeMessage(null)}
      />
    </>
  );
};

export default Login;
