// src/shared/components/DialogHost.tsx
//
// showAlert / showConfirm / showPrompt(shared/dialog/dialog.ts)가 요청한 창을 그린다. App 에 한 번만 둔다.

import { useEffect, useState, useSyncExternalStore } from "react";
import { closeDialog, getDialogQueue, subscribeDialogs } from "../dialog/dialog";
import type { DialogRequest } from "../dialog/dialog";

function DialogView({ request }: { request: DialogRequest }) {
  const [value, setValue] = useState(request.kind === "prompt" ? request.defaultValue : "");

  const finish = (ok: boolean) => {
    closeDialog(request.id);
    if (request.kind === "alert") request.resolve();
    else if (request.kind === "confirm") request.resolve(ok);
    else request.resolve(ok ? value : null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const confirmClass =
    request.kind === "confirm" && request.danger ? "tm-btn tm-btn--danger" : "tm-btn tm-btn--primary";

  return (
    <div
      className="tm-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) finish(false);
      }}
    >
      <div
        className="tm-modal tm-modal--narrow"
        role="alertdialog"
        aria-modal="true"
        aria-label={request.title}
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title">{request.title}</h3>
        </div>

        <div className="tm-modal__body">
          <p className="tm-confirm__desc" style={{ whiteSpace: "pre-line" }}>
            {request.message}
          </p>
          {request.kind === "prompt" && (
            <input
              className="tm-input tm-mt-2"
              autoFocus
              value={value}
              placeholder={request.placeholder}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") finish(true);
              }}
            />
          )}
        </div>

        <div className="tm-modal__foot">
          {request.kind !== "alert" && (
            <button type="button" className="tm-btn" onClick={() => finish(false)}>
              {request.cancelText}
            </button>
          )}
          <button
            type="button"
            className={confirmClass}
            autoFocus={request.kind !== "prompt"}
            onClick={() => finish(true)}
          >
            {request.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function DialogHost() {
  const queue = useSyncExternalStore(subscribeDialogs, getDialogQueue);
  const current = queue[0];
  if (!current) return null;
  // key: 요청마다 새 입력 상태로 시작
  return <DialogView key={current.id} request={current} />;
}
