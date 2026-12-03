import { useState, useEffect, type ReactNode } from "react";
import { GENDER_OPTIONS, AGE_GROUP_OPTIONS } from "../hooks/mate.constants";
import { getTravelStyles } from "../../../api/auth.api";
import TmSelect from "../../../shared/components/TmSelect";
import TmDateInput from "../../../shared/components/TmDateInput";
import { dateToIso, isoToDate } from "../../../shared/utils/format";

interface MateFiltersProps {
  locationFilter: string;
  setLocationFilter: (value: string) => void;
  dateFilter: Date | null;
  setDateFilter: (date: Date | null) => void;
  genderFilter: string;
  setGenderFilter: (value: string) => void;
  ageFilter: string;
  setAgeFilter: (value: string) => void;
  selectedTags: string[];
  toggleTag: (tag: string) => void;
  setCurrentPage: (page: number) => void;
  actions?: ReactNode;
}

const GENDER_FILTER_OPTIONS = ["전체", ...GENDER_OPTIONS.filter((g) => g !== "전체")];

export function MateFilters({
  locationFilter,
  setLocationFilter,
  dateFilter,
  setDateFilter,
  genderFilter,
  setGenderFilter,
  ageFilter,
  setAgeFilter,
  selectedTags,
  toggleTag,
  setCurrentPage,
  actions,
}: MateFiltersProps) {
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    getTravelStyles()
      .then((res) => setTags(res.data.map((s) => s.name)))
      .catch(() => setTags([]));
  }, []);

  return (
    <>
      <div className="mate-fb">
        <div className="mate-field">
          <label className="mate-lb" htmlFor="mate-filter-location">장소</label>
          <input
            id="mate-filter-location"
            type="text"
            className="tm-input"
            placeholder="장소 검색..."
            value={locationFilter}
            onChange={(e) => {
              setLocationFilter(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="mate-field">
          <label className="mate-lb" htmlFor="mate-filter-date">날짜</label>
          <TmDateInput
            id="mate-filter-date"
            value={dateToIso(dateFilter)}
            onChange={(v) => {
              setDateFilter(isoToDate(v));
              setCurrentPage(1);
            }}
            placeholder="날짜 선택..."
            clearable
          />
        </div>

        <div className="mate-field">
          <label className="mate-lb" htmlFor="mate-filter-gender">성별</label>
          <TmSelect
            id="mate-filter-gender"
            value={genderFilter}
            onChange={(v) => {
              setGenderFilter(v);
              setCurrentPage(1);
            }}
            options={GENDER_FILTER_OPTIONS.map((option) => ({ value: option, label: option }))}
          />
        </div>

        <div className="mate-field">
          <label className="mate-lb" htmlFor="mate-filter-age">나이</label>
          <TmSelect
            id="mate-filter-age"
            value={ageFilter}
            onChange={(v) => {
              setAgeFilter(v);
              setCurrentPage(1);
            }}
            options={AGE_GROUP_OPTIONS.map((option) => ({ value: option, label: option }))}
          />
        </div>

        {actions && <div className="mate-fb__actions">{actions}</div>}
      </div>

      {tags.length > 0 && (
        <div className="mate-tags">
          <b className="mate-tabs2__label">태그</b>
          <button
            type="button"
            onClick={() => selectedTags.forEach((t) => toggleTag(t))}
            className={`mate-chip ${selectedTags.length === 0 ? "is-on" : ""}`}
            aria-pressed={selectedTags.length === 0}
          >
            전체
          </button>
          {tags.map((tag) => {
            const isOn = selectedTags?.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`mate-chip ${isOn ? "is-on" : ""}`}
                aria-pressed={isOn}
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
