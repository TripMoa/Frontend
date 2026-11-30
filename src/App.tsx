import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./shared/components/Layout";
import { DialogHost } from "./shared/components/DialogHost";
import "./features/travelStory/styles/travelStory.css";
import TravelStoryEdit from "./features/travelStory/pages/TravelStoryEdit";
import Home from "./features/home/pages/Home";
import MyTrips from "./features/myTrips/pages/MyTrips";
import Mate from "./features/mate/pages/Mate";
import MateDetail from "./features/mate/pages/MateDetail";
import { Workspace } from "./features/workspace/pages";
import TravelStory from "./features/travelStory/pages/TravelStory";
import Login from "./features/user/pages/Login";
import UserSettings from "./features/user/pages/UserSetting";
import OAuthSuccess from "./features/user/pages/OAuthSuccess";
import ProtectedRoute from "./features/user/pages/ProtectedRoute";
import { AuthProvider } from "./features/user/pages/AuthContext";
import NoticePage from "./features/user/pages/NoticePage";
import FaqPage from "./features/user/pages/FaqPage";
import InvitePage from "./features/invite/pages/InvitePage";

export default function App() {

  
  return (
    <AuthProvider>
      <Routes>
        {/* 레이아웃 없는 페이지 */}
        <Route path="/login" element={<Login />} />
        <Route path="/oauth2/redirect" element={<OAuthSuccess />} />

        {/* 보호된 라우트: 설정 페이지 */}
        <Route element={<ProtectedRoute />}>
          <Route path="/setting" element={<UserSettings />} />
        </Route>

        {/* 레이아웃 있는 페이지 */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/mate" element={<Mate />} />
          <Route path="/mate/:postId" element={<MateDetail />} />
          <Route path="/travelstory" element={<TravelStory />} />
          <Route path="/travelstory/write" element={<TravelStory />} />
          <Route path="/travelstory/edit/:storyId" element={<TravelStoryEdit />} />
          <Route path="/travelstory/detail/:id" element={<TravelStory />} />
          <Route path="/travelstory/mystories" element={<TravelStory />} />

          {/* 초대 링크: 비로그인도 진입(안내 후 로그인 → 복귀)하므로 ProtectedRoute 밖에 둔다 */}
          <Route path="/invite/:code" element={<InvitePage />} />

          {/* 보호된 라우트: 설정 페이지 */}
          <Route element={<ProtectedRoute />}>
            <Route path="/mytrips" element={<MyTrips />} />
            <Route path="/workspace" element={<Workspace />} />
            <Route path="/workspace/:tripId" element={<Workspace />} />
            <Route path="/notice" element={<NoticePage />} />
            <Route path="/faq" element={<FaqPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <DialogHost />
    </AuthProvider>
  );
}
