import "react-datepicker/dist/react-datepicker.css";
import TmSelect from "../../../shared/components/TmSelect";
import TmDateInput from "../../../shared/components/TmDateInput";
import { dateToIso, isoToDate } from "../../../shared/utils/format";
import {
  TRANSPORT_OPTIONS,
  AGE_GROUP_OPTIONS,
  GENDER_OPTIONS,
} from "../hooks/mate.constants";

interface MateWriteModalProps {
  onClose: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  startDate: Date | null;
  endDate: Date | null;
  setStartDate: (date: Date | null) => void;
  setEndDate: (date: Date | null) => void;
  selectedTransport: string;
  setSelectedTransport: (value: string) => void;
  selectedAgeGroup: string;
  setSelectedAgeGroup: (value: string) => void;
  selectedGender: string;
  setSelectedGender: (value: string) => void;
  writeError: string | null;
}

export function MateWriteModal({
  onClose,
  onSubmit,
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  selectedTransport,
  setSelectedTransport,
  selectedAgeGroup,
  setSelectedAgeGroup,
  selectedGender,
  setSelectedGender,
  writeError,
}: MateWriteModalProps){

  return (
    <div className="tm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form
        className="tm-modal mate-dlg"
        onSubmit={onSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mate-write-title"
      >
        <div className="tm-modal__head">
          <h3 className="tm-modal__title" id="mate-write-title">모집글 쓰기</h3>
          <button type="button" className="mate-bt mate-bt--sm" onClick={onClose}>닫기</button>
        </div>

        <div className="tm-modal__body">
          <div className="mate-field">
            <label className="mate-lb mate-lb--req" htmlFor="mate-write-destination">여행지</label>
            <input
              id="mate-write-destination"
              name="destination"
              type="text"
              required
              placeholder="여행지를 입력하세요"
              className="tm-input"
            />
          </div>

          <div className="mate-grid2">
            <div className="mate-field">
              <label className="mate-lb mate-lb--req" htmlFor="mate-write-start">출발일</label>
              <TmDateInput
                id="mate-write-start"
                value={dateToIso(startDate)}
                onChange={(v) => setStartDate(isoToDate(v))}
                placeholder="출발일"
                required
              />
            </div>
            <div className="mate-field">
              <label className="mate-lb mate-lb--req" htmlFor="mate-write-end">도착일</label>
              <TmDateInput
                id="mate-write-end"
                value={dateToIso(endDate)}
                onChange={(v) => setEndDate(isoToDate(v))}
                min={dateToIso(startDate) || undefined}
                placeholder="도착일"
                required
              />
            </div>

            <div className="mate-field">
              <label className="mate-lb mate-lb--req" htmlFor="mate-write-budget">1인 예산</label>
              <div className="mate-money">
                <input
                  id="mate-write-budget"
                  name="budget"
                  type="text"
                  inputMode="numeric"
                  placeholder="1,000,000"
                  required
                  className="tm-input tm-num"
                  onInput={(e) => {
                    const input = e.currentTarget;
                    const value = input.value.replace(/[^\d]/g, '');
                    input.value = value ? parseInt(value).toLocaleString() : '';
                  }}
                />
              </div>
            </div>
            <div className="mate-field">
              <label className="mate-lb mate-lb--req" htmlFor="mate-write-transport">이동수단</label>
              <TmSelect
                id="mate-write-transport"
                value={selectedTransport}
                onChange={setSelectedTransport}
                placeholder="선택하세요"
                options={TRANSPORT_OPTIONS.map((t) => ({ value: t, label: t }))}
              />
            </div>

            <div className="mate-field">
              <label className="mate-lb mate-lb--req" htmlFor="mate-write-current">현재 인원 (본인 포함)</label>
              <input
                id="mate-write-current"
                name="currentParticipant"
                type="number"
                min="1"
                placeholder="1"
                defaultValue="1"
                required
                className="tm-input"
              />
            </div>
            <div className="mate-field">
              <label className="mate-lb mate-lb--req" htmlFor="mate-write-max">최대 모집 인원</label>
              <input
                id="mate-write-max"
                name="maxParticipant"
                type="number"
                min="2"
                max="10"
                placeholder="4"
                required
                className="tm-input"
              />
              <p className="mate-hint">2~10명</p>
            </div>

            <div className="mate-field">
              <label className="mate-lb" htmlFor="mate-write-gender">선호 성별</label>
              <TmSelect
                id="mate-write-gender"
                value={selectedGender || "무관"}
                onChange={setSelectedGender}
                options={GENDER_OPTIONS.filter((g) => g !== "전체").map((g) => ({ value: g, label: g }))}
              />
            </div>
            <div className="mate-field">
              <label className="mate-lb" htmlFor="mate-write-age">선호 나이</label>
              <TmSelect
                id="mate-write-age"
                value={selectedAgeGroup || "전체"}
                onChange={setSelectedAgeGroup}
                options={AGE_GROUP_OPTIONS.map((a) => ({ value: a, label: a }))}
              />
            </div>
          </div>

          <div className="mate-field">
            <label className="mate-lb mate-lb--req" htmlFor="mate-write-content">설명</label>
            <textarea
              id="mate-write-content"
              name="content"
              placeholder="여행 계획과 함께하고 싶은 메이트 조건을 적어주세요..."
              required
              className="tm-textarea"
              rows={5}
            />
          </div>

          {writeError && (
            <div className="mate-error" role="alert">
              {writeError}
            </div>
          )}
        </div>

        <div className="tm-modal__foot">
          <button type="button" className="mate-bt" onClick={onClose}>취소</button>
          <button type="submit" className="mate-bt mate-bt--r">등록</button>
        </div>
      </form>
    </div>
  );
}
