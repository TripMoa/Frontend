// src/shared/components/Footer.tsx
//
// 사이트 공통 푸터 (디자인 기준의 tm-footer). Layout 안의 모든 화면 맨 아래에 붙는다.

import { Link } from "react-router-dom";
import "../styles/Footer.css";

const SUPPORT_URL = "http://pf.kakao.com/_wdmjX/chat";

export default function Footer() {
  return (
    <footer className="tm-footer app-footer">
      <div className="app-footer__in">
        <div className="app-footer__brand">
          <Link to="/" className="tm-logo">TRIPMOA</Link>
          <p>같이 짜고, 같이 나누는 여행 계획</p>
        </div>

        <nav className="app-footer__links" aria-label="푸터 메뉴">
          <div className="app-footer__group">
            <b>여행</b>
            <Link to="/mytrips">내 여행</Link>
          </div>
          <div className="app-footer__group">
            <b>커뮤니티</b>
            <Link to="/mate">동행 찾기</Link>
            <Link to="/travelstory">여행기</Link>
          </div>
          <div className="app-footer__group">
            <b>도움말</b>
            <Link to="/notice">공지사항</Link>
            <Link to="/faq">자주 묻는 질문</Link>
            <a href={SUPPORT_URL} target="_blank" rel="noreferrer">카카오톡 문의</a>
          </div>
        </nav>
      </div>

      <p className="app-footer__copy">© {new Date().getFullYear()} TRIPMOA</p>
    </footer>
  );
}
