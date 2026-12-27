"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { formatDisplayDate, type RecordDTO } from "@/lib/types";

interface DashboardCalendarProps {
  records: RecordDTO[];
  onSelectRecord: (record: RecordDTO) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface DayEvent {
  id: string;
  kind: "apply" | "exam" | "other";
  label: string;
  record: RecordDTO;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toIsoDate(year: number, monthZeroIndexed: number, day: number): string {
  const m = String(monthZeroIndexed + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function DashboardCalendar({
  records,
  onSelectRecord,
  collapsed = false,
  onToggleCollapse,
}: DashboardCalendarProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, DayEvent[]>();
    const push = (iso: string, ev: DayEvent) => {
      const list = map.get(iso) ?? [];
      list.push(ev);
      map.set(iso, list);
    };

    for (const r of records) {
      if (r.isArchived) continue;
      if (r.category === "TO_APPLY" && r.closingDateExact) {
        push(r.closingDateExact, {
          id: `${r.id}-apply`,
          kind: "apply",
          label: r.institute,
          record: r,
        });
      }
      if (r.category === "UPCOMING_EXAM" && r.examDateExact) {
        push(r.examDateExact, {
          id: `${r.id}-exam`,
          kind: "exam",
          label: r.institute,
          record: r,
        });
      }
      if (
        (r.category === "NOTIFICATION_TO_COME" ||
          r.category === "WAITING_FOR_RESULTS") &&
        r.expectedDateExact
      ) {
        push(r.expectedDateExact, {
          id: `${r.id}-exp`,
          kind: "other",
          label: r.institute,
          record: r,
        });
      }
      if (r.category === "DECLARED_RESULTS" && r.resultDateExact) {
        push(r.resultDateExact, {
          id: `${r.id}-res`,
          kind: "other",
          label: r.institute,
          record: r,
        });
      }
    }

    return map;
  }, [records]);

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const totalCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;

  const selectedEvents = eventsByDate.get(selectedIso) ?? [];

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const weekDays = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() + i
      );
      return {
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
        dayNum: d.getDate(),
        weekday: WEEKDAYS[d.getDay()],
      };
    });
  }, []);

  function renderDayCell(iso: string, dayNum: number) {
    const dayEvents = eventsByDate.get(iso) ?? [];
    const hasApply = dayEvents.some((e) => e.kind === "apply");
    const hasExam = dayEvents.some((e) => e.kind === "exam");
    const hasBoth = hasApply && hasExam;
    const isToday = iso === todayIso;
    const isSelected = iso === selectedIso;

    const cellStyle = hasBoth
      ? {
          background:
            "linear-gradient(135deg, #fde047 0%, #fde047 50%, #3b82f6 50%, #3b82f6 100%)",
        }
      : undefined;

    const todayBorder = isToday ? "border-2 border-[#111827]" : "";

    return (
      <button
        key={iso}
        type="button"
        onClick={() => setSelectedIso(iso)}
        style={cellStyle}
        title={
          dayEvents.length > 0 ? dayEvents.map((e) => e.label).join(", ") : iso
        }
        className={`relative flex h-8 items-center justify-center rounded-lg text-xs font-medium transition ${todayBorder} ${
          hasBoth
            ? `font-bold text-[#111827] ${
                isSelected && !isToday
                  ? "ring-2 ring-[#111827] ring-offset-1"
                  : ""
              }`
            : hasApply
            ? `bg-[#fde047] font-bold text-[#111827] hover:bg-[#facc15] ${
                isSelected && !isToday
                  ? "ring-2 ring-[#111827] ring-offset-1"
                  : ""
              }`
            : hasExam
            ? `bg-[#3b82f6] font-bold text-[#111827] hover:bg-[#2563eb] ${
                isSelected && !isToday
                  ? "ring-2 ring-[#111827] ring-offset-1"
                  : ""
              }`
            : isToday
            ? `font-bold text-[#111827] ${
                isSelected ? "bg-[#f3f4f6]" : "hover:bg-[#f2ece3]"
              }`
            : isSelected
            ? "border border-[#9ca3af] bg-[#f3f4f6] font-semibold text-[#111827]"
            : "text-[#374151] hover:bg-[#f2ece3]"
        }`}
      >
        <span>{dayNum}</span>
      </button>
    );
  }

  return (
    <section
      className={`flex flex-col justify-between rounded-2xl bg-white p-3.5 shadow-xs ${
        collapsed
          ? "border-2 border-[#b8aea0]"
          : "border border-[#e5ddd2]"
      }`}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1.5 rounded-full bg-[#111827]" />
          <h2 className="text-sm font-semibold text-[#111827]">
            {collapsed ? "This Week" : `${MONTHS[viewMonth]} ${viewYear}`}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2.5 text-xs text-[#374151] sm:flex">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-[#ca8a04] bg-[#fde047]" />
              Last Date
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#3b82f6]" />
              Exam
            </span>
          </div>
          {!collapsed && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5ddd2] bg-[#fcfaf7] text-[#374151] hover:bg-[#f2ece3]"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = new Date();
                  setViewYear(t.getFullYear());
                  setViewMonth(t.getMonth());
                  setSelectedIso(todayIso);
                }}
                className="h-7 rounded-lg border border-[#e5ddd2] bg-[#fcfaf7] px-2 text-xs font-medium text-[#111827] hover:bg-[#f2ece3]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5ddd2] bg-[#fcfaf7] text-[#374151] hover:bg-[#f2ece3]"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={
                collapsed
                  ? "Expand calendar & KPIs"
                  : "Collapse to current week"
              }
              aria-label={
                collapsed
                  ? "Expand calendar and KPIs"
                  : "Collapse calendar and KPIs to current week"
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5ddd2] bg-[#fcfaf7] text-[#374151] hover:bg-[#f2ece3]"
            >
              {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          )}
        </div>
      </div>

      {/* Weekday Header */}
      <div className="mt-2 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#6B7280]">
        {(collapsed ? weekDays.map((d) => d.weekday) : WEEKDAYS).map(
          (w, i) => (
            <div key={`${w}-${i}`}>{w}</div>
          )
        )}
      </div>

      {/* Compact Day Cells */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {collapsed
          ? weekDays.map((d) => renderDayCell(d.iso, d.dayNum))
          : Array.from({ length: totalCells }).map((_, idx) => {
              const dayNum = idx - firstDayOfWeek + 1;
              if (dayNum < 1 || dayNum > daysInMonth) {
                return <div key={`empty-${idx}`} className="h-8" />;
              }
              return renderDayCell(
                toIsoDate(viewYear, viewMonth, dayNum),
                dayNum
              );
            })}
      </div>

      {/* Selected Day Strip */}
      <div className="mt-2 flex min-h-[28px] flex-wrap items-center gap-1.5 border-t border-[#eee8df] pt-2">
        {selectedEvents.length === 0 ? (
          <span className="text-xs text-[#6B7280]">
            No deadlines or exams on {formatDisplayDate(selectedIso, selectedIso)}
          </span>
        ) : (
          selectedEvents.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => onSelectRecord(ev.record)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-90 ${
                ev.kind === "apply"
                  ? "border border-[#ca8a04] bg-[#fef08a] text-[#111827]"
                  : ev.kind === "exam"
                  ? "bg-[#dbeafe] text-[#1e3a8a]"
                  : "bg-[#f3f4f6] text-[#374151]"
              }`}
            >
              {ev.label}
            </button>
          ))
        )}
      </div>
    </section>
  );
}
