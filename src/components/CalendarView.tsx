"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { RecordDTO } from "@/lib/types";

interface CalendarViewProps {
  records: RecordDTO[];
  onSelectRecord: (record: RecordDTO) => void;
}

interface CalendarEvent {
  id: string;
  dateIso: string;
  kind: "apply" | "exam" | "other";
  label: string;
  record: RecordDTO;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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

export function CalendarView({ records, onSelectRecord }: CalendarViewProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();

    const push = (event: CalendarEvent) => {
      const list = map.get(event.dateIso) ?? [];
      list.push(event);
      map.set(event.dateIso, list);
    };

    for (const r of records) {
      if (r.isArchived) continue;

      if (r.category === "TO_APPLY" && r.closingDateExact) {
        push({
          id: `${r.id}-close`,
          dateIso: r.closingDateExact,
          kind: "apply",
          label: r.institute,
          record: r,
        });
      }
      if (r.category === "UPCOMING_EXAM" && r.examDateExact) {
        push({
          id: `${r.id}-exam`,
          dateIso: r.examDateExact,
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
        push({
          id: `${r.id}-exp`,
          dateIso: r.expectedDateExact,
          kind: "other",
          label: r.institute,
          record: r,
        });
      }
      if (r.category === "DECLARED_RESULTS" && r.resultDateExact) {
        push({
          id: `${r.id}-res`,
          dateIso: r.resultDateExact,
          kind: "other",
          label: r.institute,
          record: r,
        });
      }
    }

    return map;
  }, [records]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-`;
  const monthCounts = useMemo(() => {
    let apply = 0;
    let exam = 0;
    for (const [iso, list] of eventsByDate.entries()) {
      if (!iso.startsWith(monthPrefix)) continue;
      for (const ev of list) {
        if (ev.kind === "apply") apply += 1;
        else if (ev.kind === "exam") exam += 1;
      }
    }
    return { apply, exam };
  }, [eventsByDate, monthPrefix]);

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const totalCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;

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

  function goToday() {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
  }

  return (
    <section className="rounded-2xl border border-[#e5ddd2] bg-white p-4 shadow-xs sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee8df] pb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#111827]">
            {MONTHS[viewMonth]} {viewYear}
          </h2>
          <p className="mt-0.5 text-xs text-[#4B5563]">
            {monthCounts.apply} application deadline
            {monthCounts.apply === 1 ? "" : "s"} · {monthCounts.exam} exam
            {monthCounts.exam === 1 ? "" : "s"} this month
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-xs text-[#4B5563]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e11d48]" />
              Closing Date
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7c3aed]" />
              Exam Date
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D1D5DB] bg-[#fcfaf7] text-[#374151] transition hover:bg-[#f2ece3]"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="h-9 rounded-xl border border-[#D1D5DB] bg-[#fcfaf7] px-3 text-xs font-medium text-[#111827] transition hover:bg-[#f2ece3]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D1D5DB] bg-[#fcfaf7] text-[#374151] transition hover:bg-[#f2ece3]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#4B5563]">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1.5">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="mt-1 grid grid-cols-7 gap-2">
        {Array.from({ length: totalCells }).map((_, idx) => {
          const dayNum = idx - firstDayOfWeek + 1;
          const isValidDay = dayNum >= 1 && dayNum <= daysInMonth;

          if (!isValidDay) {
            return (
              <div
                key={`empty-${idx}`}
                className="min-h-[92px] rounded-xl bg-[#faf7f1]/50 p-2"
              />
            );
          }

          const iso = toIsoDate(viewYear, viewMonth, dayNum);
          const dayEvents = eventsByDate.get(iso) ?? [];
          const isToday = iso === todayIso;

          return (
            <div
              key={iso}
              className={`min-h-[92px] rounded-xl border p-2 transition ${
                isToday
                  ? "border-[#4f46e5] bg-[#eef2ff]/60"
                  : "border-[#eee8df] bg-[#fcfaf7]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isToday
                      ? "bg-[#4f46e5] text-white"
                      : "text-[#374151]"
                  }`}
                >
                  {dayNum}
                </span>
              </div>

              <div className="mt-1.5 space-y-1">
                {dayEvents.map((ev) => {
                  const pillCls =
                    ev.kind === "apply"
                      ? "bg-[#ffe4e6] text-[#be123c] hover:bg-[#fecdd3]"
                      : ev.kind === "exam"
                      ? "bg-[#ede9fe] text-[#6d28d9] hover:bg-[#ddd6fe]"
                      : "bg-[#fef3c7] text-[#92400e] hover:bg-[#fde68a]";
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectRecord(ev.record)}
                      title={`${ev.record.institute} — ${ev.record.post}`}
                      className={`block w-full truncate rounded-lg px-2 py-1 text-left text-xs font-medium transition ${pillCls}`}
                    >
                      {ev.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
