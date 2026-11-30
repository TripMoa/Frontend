import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";

export default function Layout() {
  const { pathname } = useLocation();
  // 여행 작업 화면(워크스페이스)은 화면 전체를 쓰는 고정 레이아웃이라 푸터를 붙이지 않는다
  const showFooter = !pathname.startsWith("/workspace");

  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      {showFooter && <Footer />}
    </>
  );
}
