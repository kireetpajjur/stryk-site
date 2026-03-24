import { useState, useEffect, useCallback, useMemo } from 'react';
import { useFighterRating } from './use-fighter-rating';
import { useAuth } from './use-auth';
import { supabase } from '@/lib/supabase';
import {
  generateWeeklySchedule,
  shouldRegenerate,
  getMondayOfWeek,
  getTodayIndex,
  ScheduleInput,
  WeeklySchedule,
  ScheduleDay,
} from '@/lib/schedule';
import { loadCachedSchedule, saveSchedule } from '@/lib/schedule-storage';
import { TrainingMode, GroupBreakdown, FighterStance } from '@/lib/types';
import { ExperienceLevel } from '@/components/onboarding/experience-screen';
import { TrainingFrequency } from '@/components/onboarding/frequency-screen';
import { TrainingGoal } from '@/components/onboarding/goals-screen';
import { TrainingStyle } from '@/components/onboarding/training-style-screen';

interface CompletedSession {
  mode: TrainingMode;
  dayOfWeek: number; // 0=Mon .. 6=Sun
}

interface WeekProgress {
  completed: number;
  total: number;
}

export interface LastSessionInfo {
  id: string;
  mode: TrainingMode;
  durationSeconds: number;
  createdAt: string;
  activityType: string | null;
  roundId: string | null;
}

export function useWeeklySchedule() {
  const { session } = useAuth();
  const { breakdown, isLoaded: ratingsLoaded } = useFighterRating();

  const [schedule, setSchedule] = useState<WeeklySchedule | null>(null);
  const [completedSessions, setCompletedSessions] = useState<CompletedSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [profileInput, setProfileInput] = useState<Omit<ScheduleInput, 'currentRatings'> | null>(null);
  const [stance, setStance] = useState<FighterStance | null>(null);
  const [streak, setStreak] = useState(0);
  const [lastSession, setLastSession] = useState<LastSessionInfo | null>(null);

  // Fetch onboarding profile data
  useEffect(() => {
    if (!session?.user.id) return;

    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('onboarding_experience, onboarding_frequency, onboarding_goal, onboarding_training_style, onboarding_stance, onboarding_completed')
        .eq('user_id', session.user.id)
        .single();

      if (data?.onboarding_completed && data.onboarding_experience && data.onboarding_frequency && data.onboarding_goal && data.onboarding_training_style) {
        const profileStance = (data.onboarding_stance as FighterStance) ?? null;
        setStance(profileStance);
        setProfileInput({
          experience: data.onboarding_experience as ExperienceLevel,
          frequency: data.onboarding_frequency as TrainingFrequency,
          goal: data.onboarding_goal as TrainingGoal,
          style: data.onboarding_training_style as TrainingStyle,
          stance: profileStance ?? undefined,
        });
      } else {
        setProfileInput(null);
        setIsLoading(false);
      }
    })();
  }, [session?.user.id]);

  // Generate or load cached schedule
  useEffect(() => {
    if (!profileInput || !ratingsLoaded) return;

    (async () => {
      const input: ScheduleInput = {
        ...profileInput,
        currentRatings: breakdown.groups,
      };

      const cached = await loadCachedSchedule();

      if (shouldRegenerate(cached, input)) {
        const newSchedule = generateWeeklySchedule(input);
        await saveSchedule(newSchedule);
        setSchedule(newSchedule);
      } else {
        setSchedule(cached);
      }

      setIsLoading(false);
    })();
  }, [profileInput, ratingsLoaded, breakdown.groups]);

  // Fetch this week's completed training sessions + streak + last session
  useEffect(() => {
    if (!session?.user.id) return;

    (async () => {
      const mondayISO = getMondayOfWeek();

      // This week's sessions for completion tracking
      const { data: weekData } = await supabase
        .from('training_sessions')
        .select('mode, created_at')
        .eq('user_id', session.user.id)
        .gte('created_at', mondayISO);

      if (weekData) {
        const completed: CompletedSession[] = weekData.map(row => {
          const d = new Date(row.created_at);
          const jsDay = d.getDay();
          const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1;
          return { mode: row.mode as TrainingMode, dayOfWeek };
        });
        setCompletedSessions(completed);
      }

      // Last session (most recent)
      const { data: lastData } = await supabase
        .from('training_sessions')
        .select('id, mode, duration_seconds, created_at, activity_type, round_id')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (lastData && lastData.length > 0) {
        setLastSession({
          id: lastData[0].id,
          mode: lastData[0].mode as TrainingMode,
          durationSeconds: lastData[0].duration_seconds,
          createdAt: lastData[0].created_at,
          activityType: lastData[0].activity_type ?? null,
          roundId: lastData[0].round_id ?? null,
        });
      }

      // Streak: count consecutive days with at least 1 session, going backwards from today
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
      const { data: streakData } = await supabase
        .from('training_sessions')
        .select('created_at')
        .eq('user_id', session.user.id)
        .gte('created_at', fourteenDaysAgo)
        .order('created_at', { ascending: false });

      if (streakData && streakData.length > 0) {
        // Build set of dates (YYYY-MM-DD) that have sessions
        const sessionDates = new Set<string>();
        for (const row of streakData) {
          const d = new Date(row.created_at);
          sessionDates.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
        }

        // Count consecutive days backwards from today
        let count = 0;
        const today = new Date();
        for (let offset = 0; offset < 14; offset++) {
          const d = new Date(today);
          d.setDate(d.getDate() - offset);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          if (sessionDates.has(key)) {
            count++;
          } else {
            // Allow skipping today if it's early in the day — don't break streak
            if (offset === 0) continue;
            break;
          }
        }
        setStreak(count);
      }
    })();
  }, [session?.user.id, schedule]);

  // Derive today's sessions — patch reason text with live scores
  const todayIndex = getTodayIndex();
  const todaysDay = useMemo(() => {
    const day = schedule?.days[todayIndex] ?? null;
    if (!day) return null;
    // The reason text contains scores like "(55)" that were baked in at generation
    // time. Replace them with the current live scores from the fighter rating.
    return {
      ...day,
      sessions: day.sessions.map(s => {
        const liveScore = Math.round(breakdown.groups[s.targetGroup]);
        // Replace any (number) pattern in the reason with the live score
        const updatedReason = s.reason.replace(/\(\d+\)/, `(${liveScore})`);
        return updatedReason !== s.reason ? { ...s, reason: updatedReason } : s;
      }),
    };
  }, [schedule, todayIndex, breakdown.groups]);

  // Mark sessions as completed — "same day or later" matching:
  // A session fills a scheduled slot if mode matches AND was done on the
  // scheduled day or any later day (catch-up allowed, pre-completing not).
  // Full workout sessions: completed if any combo/defense/tempo done on that day.
  const completionMap = useMemo(() => {
    if (!schedule) return new Set<string>();
    const completed = new Set<string>();
    const usedSlots = new Set<string>();
    const usedCompletions = new Set<number>();

    // Pass 0: full workout sessions — mark as completed if any of the 3 block
    // modes (combo, defense, tempo) were completed on that day or later
    const fullWorkoutModes: TrainingMode[] = ['combo', 'defense', 'tempo'];
    for (const day of schedule.days) {
      for (const s of day.sessions) {
        if (!s.isFullWorkout) continue;
        const hasMatch = completedSessions.some(cs =>
          fullWorkoutModes.includes(cs.mode) && cs.dayOfWeek >= day.dayIndex,
        );
        if (hasMatch) {
          completed.add(s.id);
          usedSlots.add(s.id);
        }
      }
    }

    // Pass 1: exact day + mode match (highest priority)
    for (let ci = 0; ci < completedSessions.length; ci++) {
      const cs = completedSessions[ci];
      const day = schedule.days[cs.dayOfWeek];
      if (!day) continue;
      for (const s of day.sessions) {
        if (!usedSlots.has(s.id) && s.mode === cs.mode && !s.isOptional && !s.isFullWorkout) {
          completed.add(s.id);
          usedSlots.add(s.id);
          usedCompletions.add(ci);
          break;
        }
      }
    }

    // Pass 2: catch-up backward — fill earlier unfilled slots with later sessions
    // A session done on day X can fill a scheduled slot on day Y where Y <= X
    for (let ci = 0; ci < completedSessions.length; ci++) {
      if (usedCompletions.has(ci)) continue;
      const cs = completedSessions[ci];
      for (let dayIdx = 0; dayIdx <= cs.dayOfWeek; dayIdx++) {
        const day = schedule.days[dayIdx];
        if (!day) continue;
        for (const s of day.sessions) {
          if (!usedSlots.has(s.id) && s.mode === cs.mode && !s.isOptional && !s.isFullWorkout) {
            completed.add(s.id);
            usedSlots.add(s.id);
            usedCompletions.add(ci);
            break;
          }
        }
        if (usedCompletions.has(ci)) break;
      }
    }

    // Pass 2b: catch-up forward — fill later slots with earlier sessions
    // A session done on day X can fill a scheduled slot on day Y where
    // X < Y <= today (the day has already passed, so it's fair game).
    // Handles mid-week schedule regeneration where modes shifted days.
    const today = getTodayIndex();
    for (let ci = 0; ci < completedSessions.length; ci++) {
      if (usedCompletions.has(ci)) continue;
      const cs = completedSessions[ci];
      for (let dayIdx = cs.dayOfWeek + 1; dayIdx <= today; dayIdx++) {
        const day = schedule.days[dayIdx];
        if (!day) continue;
        for (const s of day.sessions) {
          if (!usedSlots.has(s.id) && s.mode === cs.mode && !s.isOptional && !s.isFullWorkout) {
            completed.add(s.id);
            usedSlots.add(s.id);
            usedCompletions.add(ci);
            break;
          }
        }
        if (usedCompletions.has(ci)) break;
      }
    }

    // Pass 3: optional (active recovery) sessions — exact day match
    for (let ci = 0; ci < completedSessions.length; ci++) {
      if (usedCompletions.has(ci)) continue;
      const cs = completedSessions[ci];
      const day = schedule.days[cs.dayOfWeek];
      if (!day) continue;
      for (const s of day.sessions) {
        if (!usedSlots.has(s.id) && s.mode === cs.mode && s.isOptional) {
          completed.add(s.id);
          usedSlots.add(s.id);
          break;
        }
      }
    }

    return completed;
  }, [schedule, completedSessions]);

  const weekProgress: WeekProgress = useMemo(() => {
    if (!schedule) return { completed: 0, total: 0 };
    // Only count required (non-optional) sessions
    let completedRequired = 0;
    for (const day of schedule.days) {
      for (const s of day.sessions) {
        if (!s.isOptional && completionMap.has(s.id)) completedRequired++;
      }
    }
    return {
      completed: completedRequired,
      total: schedule.totalSessions,
    };
  }, [schedule, completionMap]);

  // Compute actual mode counts and group counts — required sessions only
  const weeklyModeCounts = useMemo((): Record<TrainingMode, number> => {
    const counts: Record<TrainingMode, number> = { combo: 0, tempo: 0, defense: 0, sparring: 0, cardio: 0 };
    if (!schedule) return counts;
    for (const day of schedule.days) {
      for (const s of day.sessions) {
        if (!s.isOptional) counts[s.mode]++;
      }
    }
    return counts;
  }, [schedule]);

  const weeklyTargetGroups = useMemo((): Record<keyof GroupBreakdown, number> => {
    const counts: Record<keyof GroupBreakdown, number> = { offense: 0, defense: 0, conditioning: 0 };
    if (!schedule) return counts;
    for (const day of schedule.days) {
      for (const s of day.sessions) {
        if (!s.isOptional) counts[s.targetGroup]++;
      }
    }
    return counts;
  }, [schedule]);

  const refresh = useCallback(async () => {
    if (!profileInput || !ratingsLoaded) return;
    setIsLoading(true);
    const input: ScheduleInput = {
      ...profileInput,
      currentRatings: breakdown.groups,
    };
    const newSchedule = generateWeeklySchedule(input);
    await saveSchedule(newSchedule);
    setSchedule(newSchedule);
    setIsLoading(false);
  }, [profileInput, ratingsLoaded, breakdown.groups]);

  return {
    schedule,
    todaysDay,
    todayIndex,
    weekProgress,
    completionMap,
    isLoading,
    refresh,
    streak,
    lastSession,
    weeklyTargetGroups,
    weeklyModeCounts,
    stance,
  };
}
