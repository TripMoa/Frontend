// src/shared/dialog/dialog.ts
//
// 브라우저 기본 alert / confirm / prompt 를 대신하는 창.
// 컴포넌트·훅·이벤트 핸들러 어디서나 부를 수 있고, 화면에는 <DialogHost />(App.tsx)가 그린다.
//   await showConfirm("삭제할까요?", { danger: true })  → true / false
//   await showPrompt("이름을 입력하세요", { defaultValue: "새 공지" }) → 문자열 / null(취소)

export interface DialogOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
  /** 삭제·나가기처럼 되돌리기 어려운 동작이면 빨간 위험 버튼 */
  danger?: boolean;
}

export interface PromptOptions extends DialogOptions {
  defaultValue?: string;
  placeholder?: string;
}

export type DialogRequest =
  | { id: number; kind: "alert"; message: string; title: string; confirmText: string; resolve: () => void }
  | {
      id: number;
      kind: "confirm";
      message: string;
      title: string;
      confirmText: string;
      cancelText: string;
      danger: boolean;
      resolve: (ok: boolean) => void;
    }
  | {
      id: number;
      kind: "prompt";
      message: string;
      title: string;
      confirmText: string;
      cancelText: string;
      defaultValue: string;
      placeholder: string;
      resolve: (value: string | null) => void;
    };

let queue: DialogRequest[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export const subscribeDialogs = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getDialogQueue = () => queue;

export const closeDialog = (id: number) => {
  queue = queue.filter((d) => d.id !== id);
  emit();
};

const push = (request: DialogRequest) => {
  queue = [...queue, request];
  emit();
};

export const showAlert = (message: string, options: DialogOptions = {}): Promise<void> =>
  new Promise((resolve) => {
    push({
      id: nextId++,
      kind: "alert",
      message,
      title: options.title ?? "알림",
      confirmText: options.confirmText ?? "확인",
      resolve,
    });
  });

export const showConfirm = (message: string, options: DialogOptions = {}): Promise<boolean> =>
  new Promise((resolve) => {
    push({
      id: nextId++,
      kind: "confirm",
      message,
      title: options.title ?? "확인",
      confirmText: options.confirmText ?? "확인",
      cancelText: options.cancelText ?? "취소",
      danger: options.danger ?? false,
      resolve,
    });
  });

export const showPrompt = (message: string, options: PromptOptions = {}): Promise<string | null> =>
  new Promise((resolve) => {
    push({
      id: nextId++,
      kind: "prompt",
      message,
      title: options.title ?? "입력",
      confirmText: options.confirmText ?? "확인",
      cancelText: options.cancelText ?? "취소",
      defaultValue: options.defaultValue ?? "",
      placeholder: options.placeholder ?? "",
      resolve,
    });
  });
