import { useEffect, useState } from "react";
import {
  Video,
  Calendar,
  Clock,
  Loader2,
  AlertCircle,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import type { ApiError } from "@/lib/api-client";
import { toast } from "sonner";

// ─── Types ───────────────────────────────────────────────────

interface Enrollment {
  id: number;
  course_id: number;
  status: string;
  source: string;
  enrolled_at: string;
}

interface Course {
  id: number;
  title: string;
}

interface LiveSession {
  id: number;
  title: string;
  scheduled_at: string;
  duration_minutes: number;
  meet_link: string;
  status: string;
}

interface SessionWithCourse extends LiveSession {
  course_id: number;
  course_title: string;
}

// ─── Helpers ─────────────────────────────────────────────────

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isUpcoming(session: SessionWithCourse): boolean {
  const end =
    new Date(session.scheduled_at).getTime() +
    session.duration_minutes * 60 * 1000;
  return end > Date.now() && session.status.toLowerCase() !== "cancelled";
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    scheduled: "bg-[#e8f5e9] text-[#1b5e20]",
    completed: "bg-gray-100 text-gray-500",
    cancelled: "bg-red-50 text-red-500",
  };
  return map[status.toLowerCase()] ?? "bg-gray-100 text-gray-500";
}

// ─── Session row ────────────────────────────────────────────

function SessionRow({ session }: { session: SessionWithCourse }) {
  const [isJoining, setIsJoining] = useState(false);

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      const data = await apiRequest<Record<string, unknown>>(
        `/live/sessions/${session.id}/join`,
        { method: "POST" },
      );

      // Response shape hasn't been confirmed live yet — log whatever
      // comes back so we can adjust this if it differs from the guess.
      console.log("Join session response:", data);

      const joinUrl =
        (data.meet_link as string | undefined) ??
        (data.join_url as string | undefined) ??
        session.meet_link;

      if (joinUrl) {
        window.open(joinUrl, "_blank", "noopener,noreferrer");
      } else {
        console.error("No usable link in join response or session data:", data);
        toast.error("Could not find the class link. Check the console.");
      }
    } catch (err) {
      const apiErr = err as ApiError;
      console.error("Join session failed:", apiErr);
      toast.error(apiErr.message ?? "Failed to join the class.");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="flex items-center gap-4 px-5 py-4 border-b border-gray-50 last:border-0">
      <div className="w-10 h-10 rounded-lg bg-[#e8f5e9] flex items-center justify-center shrink-0">
        <Video className="w-4 h-4 text-[#1b5e20]" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[#1a2332] truncate">
          {session.title}
        </p>
        <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
          <BookOpen className="w-3 h-3 shrink-0" />
          {session.course_title}
          <span className="text-gray-300">·</span>
          <Calendar className="w-3 h-3 shrink-0" />
          {formatDateTime(session.scheduled_at)}
          <span className="text-gray-300">·</span>
          <Clock className="w-3 h-3 shrink-0" />
          {session.duration_minutes} min
        </p>
      </div>
      <span
        className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 hidden sm:inline-block ${statusBadge(
          session.status,
        )}`}
      >
        {session.status}
      </span>
      <button
        onClick={handleJoin}
        disabled={isJoining}
        className="flex items-center gap-1.5 bg-[#1b5e20] text-white text-xs font-semibold px-4 py-2 rounded-lg hover:bg-[#145218] disabled:opacity-60 transition-colors shrink-0"
      >
        {isJoining ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <ExternalLink className="w-3.5 h-3.5" />
        )}
        Join
      </button>
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────

export default function StudentLiveClasses() {
  const [sessions, setSessions] = useState<SessionWithCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [enrollments, courses] = await Promise.all([
          apiRequest<Enrollment[]>("/payments/my-enrollments"),
          apiRequest<Course[]>("/catalog/courses"),
        ]);

        const enrolledCourses = enrollments
          .map((e) => courses.find((c) => c.id === e.course_id))
          .filter((c): c is Course => Boolean(c));

        const results = await Promise.allSettled(
          enrolledCourses.map((course) =>
            apiRequest<LiveSession[]>(
              `/live/courses/${course.id}/sessions`,
            ).then(
              (list) =>
                list.map((s) => ({
                  ...s,
                  course_id: course.id,
                  course_title: course.title,
                })) as SessionWithCourse[],
            ),
          ),
        );

        const merged: SessionWithCourse[] = [];
        for (const r of results) {
          if (r.status === "fulfilled") {
            merged.push(...r.value);
          } else {
            console.error("Failed to load sessions for a course:", r.reason);
          }
        }

        merged.sort(
          (a, b) =>
            new Date(a.scheduled_at).getTime() -
            new Date(b.scheduled_at).getTime(),
        );

        setSessions(merged);
      } catch (err) {
        console.error("Load live classes failed:", err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  const upcoming = sessions.filter(isUpcoming);
  const past = sessions.filter((s) => !isUpcoming(s));

  return (
    <div className="p-5 sm:p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-lg font-bold text-[#1a2332]">Live classes</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Upcoming and past sessions across your enrolled courses.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          <span className="text-sm">Loading live classes...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-2">
          <AlertCircle className="w-7 h-7" />
          <p className="text-sm">
            Failed to load live classes. Please refresh.
          </p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl px-6 py-16 text-center">
          <Video className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-semibold text-gray-500 mb-1">
            No live classes yet
          </p>
          <p className="text-xs text-gray-400">
            Sessions scheduled by your instructors will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-[#1a2332] mb-3">
              Upcoming ({upcoming.length})
            </h2>
            {upcoming.length === 0 ? (
              <div className="bg-white border border-gray-100 rounded-xl px-5 py-8 text-center text-gray-400 text-sm">
                No upcoming sessions right now.
              </div>
            ) : (
              <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
                {upcoming.map((s) => (
                  <SessionRow key={s.id} session={s} />
                ))}
              </div>
            )}
          </div>

          {past.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-[#1a2332] mb-3">
                Past sessions ({past.length})
              </h2>
              <div className="bg-white border border-gray-100 rounded-xl overflow-hidden opacity-70">
                {past.map((s) => (
                  <SessionRow key={s.id} session={s} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
