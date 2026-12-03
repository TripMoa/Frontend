// src\features\workspace\pages\Workspace.tsx

import { useEffect } from "react";
import "../styles/layout.css";
import {
  WorkspaceCoreProvider,
} from "../hooks/useWorkspaceCore";

import WorkspaceLayout from "../components/layout/WorkspaceLayout";
import WorkspaceSidebar from "../components/layout/WorkspaceSidebar";
import WorkspaceCenter from "../components/layout/WorkspaceCenter";
import WorkspaceTour from "../components/layout/WorkspaceTour";
import { useNotices } from "../hooks/useNotices";

/* =========================
   Provider 내부 실제 UI
========================= */
const WorkspaceContent: React.FC = () => {
  const noticeStore = useNotices();

  return (
    <>
      <WorkspaceLayout>
        <WorkspaceSidebar />

        <WorkspaceCenter noticeStore={noticeStore} />

        {/* WorkspaceRight 미사용 */}
      </WorkspaceLayout>
      <WorkspaceTour />
    </>
  );
};

/* =========================
   Workspace Page
========================= */
const Workspace: React.FC = () => {
  useEffect(() => {
    document.documentElement.classList.add("ws-hide-scrollbar");

    return () => {
      document.documentElement.classList.remove("ws-hide-scrollbar");
    };
  }, []);

  return (
    <WorkspaceCoreProvider>
      <main>
        <WorkspaceContent />
      </main>
    </WorkspaceCoreProvider>
  );
};

export default Workspace;
