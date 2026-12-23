
"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Bell,
  CalendarDays,
  Clock3,
  CheckCircle2,
  Archive,
  Search,
  Plus,
  SlidersHorizontal,
  Download,
  ChevronDown,
  ArrowUpRight,
  BriefcaseBusiness,
  GraduationCap,
  Settings,
  Sun,
  Moon,
  FileClock,
  CircleDot,
  MoreHorizontal,
  Building2,
  BookOpen,
  History,
  X,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "To Apply", icon: BriefcaseBusiness },
  { label: "Upcoming Exams", icon: CalendarDays },
  { label: "Waiting for Results", icon: Clock3 },
  { label: "Declared Results", icon: CheckCircle2 },
  { label: "Notifications To Come", icon: Bell },
  { label: "Rejected Posts", icon: Archive },
];

const metrics = [
  {
    title: "Applications to Apply",
    value: "—",
    note: "Active opportunities",
    color: "pink",
    icon: BriefcaseBusiness,
  },
  {
    title: "Upcoming Exams",
    value: "—",
    note: "Exams on your tracker",
    color: "yellow",
    icon: CalendarDays,
  },
  {
    title: "Results Awaited",
    value: "—",
    note: "Recruitments in progress",
    color: "purple",
    icon: FileClock,
  },
];

const deadlines = [
  {
    name: "Application deadline",
    institute: "Add an application to get started",
    date: "No date added",
    status: "Add deadline",
    color: "pink",
  },
  {
    name: "Upcoming recruitment",
    institute: "Your next opportunity will appear here",
    date: "No date added",
    status: "Not scheduled",
    color: "yellow",
  },
  {
    name: "Exam preparation",
    institute: "Track your upcoming examination",
    date: "No date added",
    status: "Add exam date",
    color: "blue",
  },
  {
    name: "Result announcement",
    institute: "Keep track of awaited results",
    date: "No date added",
    status: "Awaiting update",
    color: "purple",
  },
];

const exams = [
  {
    institute: "GATE",
    post: "Computer Science & IT",
    detail: "Exam date to be confirmed",
    color: "purple",
  },
  {
    institute: "RRB NTPC",
    post: "Graduate Posts",
    detail: "Exam schedule to be confirmed",
    color: "yellow",
  },
  {
    institute: "EXIM Bank",
    post: "Management Trainee · Digital Technology",
    detail: "Recruitment progress",
    color: "pink",
  },
];

const recentItems = [
  {
    title: "Application tracker",
    detail: "Organise notifications, fees and deadlines.",
    icon: BriefcaseBusiness,
    color: "pink",
  },
  {
    title: "Exam preparation",
    detail: "Keep exam dates and syllabus in one place.",
    icon: GraduationCap,
    color: "purple",
  },
  {
    title: "Results and history",
    detail: "Record outcomes and track your progress.",
    icon: History,
    color: "blue",
  },
];

const tones: Record<string, string> = {
  pink: "bg-[#f4c7c6]",
  yellow: "bg-[#f8e2b9]",
  purple: "bg-[#d8d1fa]",
  blue: "bg-[#c8edf1]",
};

function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: string;
}) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-[17px] font-semibold tracking-tight text-[#292725]">
          {title}
        </h2>
        <p className="mt-1 text-xs text-[#827b73]">{subtitle}</p>
      </div>
      {action && (
        <button className="shrink-0 text-xs font-medium text-[#777067] transition hover:text-black">
          {action}
        </button>
      )}
    </div>
  );
}

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);
  const [showNotice, setShowNotice] = useState(true);

  const filteredExams = exams.filter((exam) =>
    `${exam.institute} ${exam.post} ${exam.detail}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <main
      className={`relative min-h-screen overflow-hidden ${
        dark ? "bg-[#242321]" : "bg-[#f1c5c2]"
      } p-0 transition-colors`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-[-12px] overflow-hidden text-center text-[clamp(90px,18vw,240px)] font-black leading-none tracking-[-0.09em] ${
          dark ? "text-white/[0.035]" : "text-white/30"
        }`}
      >
        Dashboard
      </div>

      <div
        className={`relative mx-auto flex min-h-screen w-full max-w-none overflow-hidden rounded-none border-0 shadow-none-[calc(100vh-80px)] sm:rounded-[34px] ${
          dark
            ? "border-[#48443f] bg-[#302e2b] text-[#f3eee8]"
            : "border-white/70 bg-[#fcfaf7] text-[#292725]"
        }`}
      >
        <aside className="hidden w-[78px] shrink-0 flex-col items-center border-r border-black/[0.045] py-7 sm:flex lg:w-[92px]">
          <div className="flex h-12 w-12 items-center justify-center rounded-[17px] bg-[#b9efdc] text-[#152e26]">
            <BriefcaseBusiness size={23} strokeWidth={2.1} />
          </div>

          <div className="mt-10 flex flex-col items-center gap-2">
            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                title={label}
                aria-label={label}
                onClick={() => setActive(label)}
                className={`group relative flex h-12 w-12 items-center justify-center rounded-[16px] transition ${
                  active === label
                    ? "bg-[#242321] text-white shadow-md"
                    : "text-[#81796f] hover:bg-[#f0e9df] hover:text-[#292725]"
                }`}
              >
                <Icon size={19} strokeWidth={1.8} />
                {active === label && (
                  <span className="absolute -left-[17px] h-5 w-[3px] rounded-full bg-[#a9e9d3]" />
                )}
                <span className="pointer-events-none absolute left-[58px] z-30 hidden whitespace-nowrap rounded-lg bg-[#242321] px-3 py-2 text-xs text-white shadow-lg group-hover:block">
                  {label}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-auto flex flex-col items-center gap-2">
            <button
              title="Toggle light/dark appearance"
              onClick={() => setDark(!dark)}
              className={`flex h-12 w-12 items-center justify-center rounded-[16px] transition ${
                dark
                  ? "bg-[#242321] text-white"
                  : "bg-[#f0e9df] text-[#655d53] hover:bg-[#e9dfd3]"
              }`}
            >
              {dark ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <button
              title="Settings"
              onClick={() => setActive("Settings")}
              className="flex h-12 w-12 items-center justify-center rounded-[16px] text-[#81796f] hover:bg-[#f0e9df]"
            >
              <Settings size={19} />
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="px-5 pb-5 pt-7 sm:px-8 sm:pb-6 sm:pt-9 lg:px-10">
            <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#b9efdc] text-[#152e26] sm:hidden">
                  <BriefcaseBusiness size={21} />
                </div>
                <div>
                  <h1 className="text-[23px] font-medium tracking-[-0.045em] sm:text-[30px]">
                    Welcome back, <span className="font-bold">Topper!</span>
                  </h1>
                  <p className="mt-1 text-xs text-[#827b73] sm:text-sm">
                    Your recruitment journey, all in one place.
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-2">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-[15px] border border-black/[0.025] bg-[#f2ece3] px-3.5 sm:min-w-[230px] xl:w-[330px] xl:flex-none">
                  <Search size={18} className="shrink-0 text-[#665f56]" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search everything..."
                    className="min-w-0 flex-1 bg-transparent text-xs text-[#292725] outline-none placeholder:text-[#81796f]"
                  />
                  {query && (
                    <button
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                    >
                      <X size={15} className="text-[#81796f]" />
                    </button>
                  )}
                </label>
                <button
                  aria-label="Notifications"
                  title="Notifications"
                  className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-[#f2ece3] text-[#292725] transition hover:bg-[#eae1d6]"
                >
                  <Bell size={18} />
                  <span className="absolute right-[11px] top-[10px] h-1.5 w-1.5 rounded-full bg-[#ee9a91]" />
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <nav className="flex max-w-full flex-wrap items-center gap-1.5">
                {["Dashboard", "To Apply", "Exams", "Results"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() =>
                      setActive(
                        tab === "Exams"
                          ? "Upcoming Exams"
                          : tab === "Results"
                          ? "Waiting for Results"
                          : tab
                      )
                    }
                    className={`rounded-[14px] px-4 py-3 text-xs transition sm:text-sm ${
                      (tab === "Dashboard" && active === "Dashboard") ||
                      (tab === "To Apply" && active === "To Apply") ||
                      (tab === "Exams" && active === "Upcoming Exams") ||
                      (tab === "Results" &&
                        active === "Waiting for Results")
                        ? "bg-[#242321] text-white shadow-[0_3px_0_rgba(0,0,0,0.12)]"
                        : "bg-[#f2ece3] text-[#39352f] hover:bg-[#eae1d6]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <button
                  title="Calendar"
                  className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#f2ece3] text-[#39352f] hover:bg-[#eae1d6]"
                >
                  <CalendarDays size={18} />
                </button>
                <button
                  onClick={() => setShowNotice(!showNotice)}
                  className="flex h-11 items-center gap-2 rounded-[14px] bg-[#f2ece3] px-3.5 text-xs text-[#39352f] hover:bg-[#eae1d6]"
                >
                  Filter <SlidersHorizontal size={16} />
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex h-11 items-center gap-2 rounded-[14px] bg-[#b9efdc] px-3.5 text-xs font-medium text-[#173b2e] transition hover:bg-[#a3e5ce]"
                >
                  Export <Download size={16} />
                </button>
              </div>
            </div>
          </header>

          <div className="flex-1 px-5 pb-7 sm:px-8 lg:px-10">
            {active === "Settings" ? (
              <section className="rounded-[22px] bg-[#f2ece3] p-6">
                <h2 className="text-xl font-semibold">Appearance</h2>
                <p className="mt-2 text-sm text-[#827b73]">
                  Switch between the light and dark visual previews.
                </p>
                <button
                  onClick={() => setDark(!dark)}
                  className="mt-5 rounded-xl bg-[#242321] px-4 py-3 text-sm text-white"
                >
                  Toggle appearance
                </button>
              </section>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {metrics.map(({ title, value, note, color, icon: Icon }) => (
                    <div
                      key={title}
                      className="rounded-[20px] bg-[#f1ece3] p-2"
                    >
                      <div className="flex items-center justify-between px-2.5 pb-2 pt-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-3 w-[4px] rounded-full ${tones[color]}`}
                          />
                          <h2 className="text-xs font-medium text-[#39352f]">
                            {title}
                          </h2>
                        </div>
                        <button
                          title="More options"
                          className="text-[#81796f] hover:text-black"
                        >
                          <MoreHorizontal size={19} />
                        </button>
                      </div>

                      <div
                        className={`min-h-[122px] rounded-[15px] p-4 ${tones[color]}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[32px] font-semibold leading-none tracking-[-0.06em] text-[#242321]">
                            {value}
                          </p>
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/65 text-[#292725]">
                            <Icon size={17} />
                          </span>
                        </div>
                        <p className="mt-3 text-[11px] text-[#51483f]">
                          {note}
                        </p>
                        <button
                          onClick={() => setActive(title)}
                          className="mt-3 flex items-center gap-2 text-[11px] font-medium text-[#39352f] hover:underline"
                        >
                          See details <ArrowUpRight size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-1 items-start gap-5 2xl:grid-cols-[1.65fr_0.85fr]">
                  <section className="min-w-0 rounded-[22px] bg-white p-4 sm:p-6">
                    <SectionTitle
                      title="Recruitment Timeline"
                      subtitle="Your opportunities and important milestones."
                      action="View all"
                    />

                    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        {["All activity", "Applications", "Exams"].map(
                          (filter, index) => (
                            <span
                              key={filter}
                              className={`rounded-full px-3 py-2 text-[10px] ${
                                index === 0
                                  ? "bg-[#242321] text-white"
                                  : "bg-[#f2ece3] text-[#665f56]"
                              }`}
                            >
                              {filter}
                            </span>
                          )
                        )}
                      </div>
                      <button className="flex items-center gap-1.5 rounded-xl bg-[#f2ece3] px-3 py-2 text-[11px] text-[#39352f]">
                        All dates <ChevronDown size={14} />
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <div className="min-w-[470px]">
                        <div className="grid grid-cols-4 gap-2">
                          {["TO APPLY", "UPCOMING", "RESULTS", "PLANNING"].map(
                            (heading) => (
                              <div
                                key={heading}
                                className="rounded-lg bg-[#f2ece3] px-2 py-3 text-center text-[9px] font-medium tracking-wide text-[#665f56]"
                              >
                                {heading}
                              </div>
                            )
                          )}
                        </div>

                        <div className="relative mt-4 space-y-3 pb-2 pt-1">
                          <div className="pointer-events-none absolute bottom-0 left-[12.5%] top-0 border-l border-dashed border-[#e3dcd2]" />
                          <div className="pointer-events-none absolute bottom-0 left-[37.5%] top-0 border-l border-dashed border-[#e3dcd2]" />
                          <div className="pointer-events-none absolute bottom-0 left-[62.5%] top-0 border-l border-dashed border-[#e3dcd2]" />
                          <div className="pointer-events-none absolute bottom-0 left-[87.5%] top-0 border-l border-dashed border-[#e3dcd2]" />

                          {deadlines.map((item) => (
                            <div
                              key={item.name}
                              className="relative grid min-h-[68px] grid-cols-4 gap-2"
                            >
                              <div className="col-span-2 flex items-center">
                                <div
                                  className={`relative z-[1] w-full rounded-[13px] border border-black/[0.025] p-3 ${tones[item.color]}`}
                                >
                                  <div className="flex items-start gap-2">
                                    <span className="mt-0.5 rounded-lg bg-white/65 p-1.5 text-[#51483f]">
                                      <Building2 size={14} />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-medium text-[#292725]">
                                        {item.name}
                                      </p>
                                      <p className="mt-1 truncate text-[10px] text-[#665f56]">
                                        {item.institute}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <div className="col-span-2 flex items-center">
                                <div className="relative z-[1] w-full rounded-[12px] bg-[#faf7f1] px-3 py-3">
                                  <p className="text-[10px] font-medium text-[#51483f]">
                                    {item.date}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[#827b73]">
                                    {item.status}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 rounded-[13px] bg-[#f7f2ea] p-3">
                      <CircleDot size={15} className="shrink-0 text-[#9c8d78]" />
                      <p className="text-[10px] leading-5 text-[#756c61]">
                        Add your recruitment records to populate this timeline
                        with your real deadlines and milestones.
                      </p>
                    </div>
                  </section>

                  <div className="flex min-w-0 flex-col gap-4">
                    <section className="rounded-[22px] bg-[#f1ece3] p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-[19px] font-semibold tracking-tight">
                            Recruitment Insights
                          </h2>
                          <p className="mt-1 text-[11px] text-[#827b73]">
                            Keep your next move in focus.
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#f3c9c6] px-2.5 py-1.5 text-[9px] text-[#664340]">
                          Your workspace
                        </span>
                      </div>

                      <div className="relative flex h-[130px] items-center justify-center overflow-hidden">
                        <div className="absolute h-28 w-28 rounded-full bg-[#c9c0f6]/70 blur-2xl" />
                        <div className="absolute ml-12 mt-6 h-20 w-20 rounded-full bg-[#f1a9a7]/80 blur-xl" />
                        <div className="absolute -ml-10 mt-8 h-16 w-16 rounded-full bg-[#b9efdc]/80 blur-xl" />
                        <div className="relative flex h-14 w-14 items-center justify-center rounded-[19px] border border-white/80 bg-white/75 shadow-sm">
                          <GraduationCap size={27} strokeWidth={1.5} />
                        </div>
                      </div>

                      <div className="rounded-[14px] bg-white px-3 py-3">
                        <p className="text-xs font-medium text-[#39352f]">
                          What needs your attention?
                        </p>
                        <p className="mt-1 text-[10px] leading-5 text-[#827b73]">
                          Your deadline reminders and progress summaries will
                          appear here as your records are added.
                        </p>
                      </div>
                    </section>

                    <section className="rounded-[22px] bg-[#f1ece3] p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-[19px] font-semibold tracking-tight">
                            Next on your list
                          </h2>
                          <p className="mt-1 text-[11px] text-[#827b73]">
                            Important recruitment milestones.
                          </p>
                        </div>
                        <CalendarDays size={21} className="text-[#756c61]" />
                      </div>

                      <div className="mt-4 space-y-2">
                        {filteredExams.map((exam) => (
                          <div
                            key={exam.institute}
                            className={`rounded-[15px] p-3.5 ${tones[exam.color]}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70">
                                {exam.institute === "GATE" ? (
                                  <GraduationCap size={18} />
                                ) : exam.institute === "RRB NTPC" ? (
                                  <CalendarDays size={17} />
                                ) : (
                                  <BriefcaseBusiness size={17} />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#292725]">
                                  {exam.institute}
                                </p>
                                <p className="mt-1 text-[10px] leading-4 text-[#51483f]">
                                  {exam.post}
                                </p>
                                <p className="mt-2 text-[10px] text-[#665f56]">
                                  {exam.detail}
                                </p>
                              </div>
                              <button
                                aria-label={`Open ${exam.institute}`}
                                className="shrink-0 rounded-lg bg-white/60 p-1.5 text-[#51483f]"
                              >
                                <ArrowUpRight size={15} />
                              </button>
                            </div>
                          </div>
                        ))}
                        {filteredExams.length === 0 && (
                          <p className="rounded-xl bg-white p-4 text-xs text-[#827b73]">
                            No matching sample items. Your search will cover
                            saved records once the database is connected.
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => setActive("Upcoming Exams")}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-[13px] border border-[#dfd6ca] bg-white/60 py-3 text-xs font-medium text-[#39352f] transition hover:bg-white"
                      >
                        View upcoming exams <ArrowUpRight size={15} />
                      </button>
                    </section>
                  </div>
                </div>

                <section className="mt-5 rounded-[22px] bg-white p-5 sm:p-6">
                  <SectionTitle
                    title="Your recruitment workspace"
                    subtitle="Shortcuts to the areas you use most."
                    action="View history"
                  />
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {recentItems.map(
                      ({ title, detail, icon: Icon, color }) => (
                        <button
                          key={title}
                          onClick={() =>
                            setActive(
                              title === "Application tracker"
                                ? "To Apply"
                                : title === "Exam preparation"
                                ? "Upcoming Exams"
                                : "Declared Results"
                            )
                          }
                          className="flex items-start gap-3 rounded-[15px] border border-[#eee8df] p-4 text-left transition hover:border-[#d7cbbd] hover:bg-[#fcfaf7]"
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${tones[color]}`}
                          >
                            <Icon size={19} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-semibold text-[#39352f]">
                              {title}
                            </span>
                            <span className="mt-1.5 block text-[11px] leading-5 text-[#827b73]">
                              {detail}
                            </span>
                          </span>
                          <ArrowUpRight
                            size={15}
                            className="shrink-0 text-[#a49a8e]"
                          />
                        </button>
                      )
                    )}
                  </div>
                </section>

                {showNotice && (
                  <div className="mt-4 flex items-start justify-between gap-3 rounded-[15px] border border-[#e9dfd2] bg-[#f5efe6] p-4">
                    <div className="flex gap-3">
                      <BookOpen
                        size={17}
                        className="mt-0.5 shrink-0 text-[#756c61]"
                      />
                      <p className="text-[11px] leading-5 text-[#756c61]">
                        <span className="font-semibold text-[#39352f]">
                          Preview mode.
                        </span>{" "}
                        This is the visual design stage. Counts, records, Excel
                        export and permanent storage will be connected in the
                        next development stages.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowNotice(false)}
                      aria-label="Dismiss preview notice"
                      className="shrink-0 text-[#827b73] hover:text-black"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}

                <footer className="flex flex-wrap items-center justify-between gap-2 py-5 text-[10px] text-[#968b7f]">
                  <p>Recruitment Tracker · Personal workspace</p>
                  <p>Local-first · Your data stays on your device</p>
                </footer>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}