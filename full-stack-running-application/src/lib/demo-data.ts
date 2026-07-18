import { db } from "@/db";
import { goals, runs, trainingPlans, users, workouts } from "@/db/schema";
import { hashPassword } from "@/lib/security";
import { eq } from "drizzle-orm";

export const DEMO_EMAIL = "demo@stridecoach.local";
export const DEMO_PASSWORD = "runstrong";

function day(offset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
}

function pace(distanceKm: number, durationMin: number) {
  return Math.round((durationMin * 60) / Math.max(distanceKm, 0.1));
}

export async function ensureDemoData() {
  let [demoUser] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);

  if (!demoUser) {
    [demoUser] = await db
      .insert(users)
      .values({
        name: "Maya Thompson",
        email: DEMO_EMAIL,
        passwordHash: hashPassword(DEMO_PASSWORD),
        avatarGradient: "from-orange-500 via-pink-500 to-violet-500",
      })
      .returning();
  }

  const [existingPlan] = await db
    .select({ id: trainingPlans.id })
    .from(trainingPlans)
    .where(eq(trainingPlans.userId, demoUser.id))
    .limit(1);

  if (existingPlan) {
    return demoUser;
  }

  const [halfPlan, basePlan] = await db
    .insert(trainingPlans)
    .values([
      {
        userId: demoUser.id,
        name: "Lisbon Half Marathon Builder",
        raceType: "Half marathon",
        level: "Intermediate",
        goal: "Run sub 1:45 with confident negative splits",
        startDate: day(-21),
        raceDate: day(67),
        weeklyRuns: 5,
        status: "active",
        color: "#f97316",
      },
      {
        userId: demoUser.id,
        name: "Winter Aerobic Base",
        raceType: "10K",
        level: "Improver",
        goal: "Build durable weekly mileage before speed work",
        startDate: day(18),
        raceDate: day(118),
        weeklyRuns: 4,
        status: "planned",
        color: "#14b8a6",
      },
    ])
    .returning();

  const insertedWorkouts = await db
    .insert(workouts)
    .values([
      {
        userId: demoUser.id,
        planId: halfPlan.id,
        title: "Easy aerobic miles + strides",
        scheduledDate: day(-3),
        type: "Easy",
        distanceKm: "8.00",
        durationMin: 48,
        intensity: "low",
        status: "completed",
        notes: "Keep it conversational and finish with 6 x 20s relaxed strides.",
      },
      {
        userId: demoUser.id,
        planId: halfPlan.id,
        title: "Threshold cruise intervals",
        scheduledDate: day(1),
        type: "Tempo",
        distanceKm: "11.00",
        durationMin: 58,
        intensity: "moderate-hard",
        status: "scheduled",
        notes: "2 km warm-up, 4 x 8 min threshold with 2 min jog, cool down.",
      },
      {
        userId: demoUser.id,
        planId: halfPlan.id,
        title: "Long run with steady finish",
        scheduledDate: day(4),
        type: "Long run",
        distanceKm: "18.00",
        durationMin: 102,
        intensity: "moderate",
        status: "scheduled",
        notes: "Last 20 minutes at planned half-marathon effort if feeling fresh.",
      },
      {
        userId: demoUser.id,
        planId: halfPlan.id,
        title: "Recovery shuffle",
        scheduledDate: day(6),
        type: "Recovery",
        distanceKm: "6.00",
        durationMin: 39,
        intensity: "very low",
        status: "scheduled",
        notes: "Soft surface if possible. Mobility after the run.",
      },
      {
        userId: demoUser.id,
        planId: basePlan.id,
        title: "Base reset benchmark",
        scheduledDate: day(22),
        type: "Benchmark",
        distanceKm: "5.00",
        durationMin: 26,
        intensity: "controlled",
        status: "scheduled",
        notes: "Run smooth, not maximal. Capture RPE and average HR.",
      },
    ])
    .returning();

  await db.insert(runs).values([
    {
      userId: demoUser.id,
      workoutId: insertedWorkouts[0]?.id ?? null,
      title: "Canal path shakeout",
      runDate: day(-3),
      distanceKm: "8.20",
      durationMin: 47,
      averagePaceSec: pace(8.2, 47),
      effort: 4,
      route: "Regent's Canal",
      notes: "Legs felt bouncy after two rest days. Strides were crisp.",
    },
    {
      userId: demoUser.id,
      workoutId: null,
      title: "Lunch tempo progression",
      runDate: day(-6),
      distanceKm: "10.60",
      durationMin: 55,
      averagePaceSec: pace(10.6, 55),
      effort: 7,
      route: "Victoria Park loops",
      notes: "Progressed from 5:25/km to 4:45/km. Good control.",
    },
    {
      userId: demoUser.id,
      workoutId: null,
      title: "Sunday long run",
      runDate: day(-9),
      distanceKm: "16.40",
      durationMin: 96,
      averagePaceSec: pace(16.4, 96),
      effort: 6,
      route: "River loop",
      notes: "Practiced gels at 40 and 75 minutes. No stomach issues.",
    },
    {
      userId: demoUser.id,
      workoutId: null,
      title: "Track 800s",
      runDate: day(-13),
      distanceKm: "9.10",
      durationMin: 50,
      averagePaceSec: pace(9.1, 50),
      effort: 8,
      route: "Community track",
      notes: "6 x 800m averaged 3:28. Windy back straight.",
    },
    {
      userId: demoUser.id,
      workoutId: null,
      title: "Recovery with Leo",
      runDate: day(-16),
      distanceKm: "6.50",
      durationMin: 41,
      averagePaceSec: pace(6.5, 41),
      effort: 3,
      route: "Hackney Marshes",
      notes: "Kept it truly easy. Left calf loosened after 2 km.",
    },
    {
      userId: demoUser.id,
      workoutId: null,
      title: "Hilly endurance run",
      runDate: day(-20),
      distanceKm: "13.20",
      durationMin: 78,
      averagePaceSec: pace(13.2, 78),
      effort: 6,
      route: "Highgate hills",
      notes: "Strong on the climbs. Downhills stayed relaxed.",
    },
  ]);

  await db.insert(goals).values([
    {
      userId: demoUser.id,
      title: "Half marathon race time",
      targetType: "time",
      targetValue: "105.00",
      progressValue: "109.00",
      deadline: day(67),
      status: "active",
      notes: "Target is 1:45:00. Current projection from threshold work is about 1:49.",
    },
    {
      userId: demoUser.id,
      title: "Monthly distance",
      targetType: "distance",
      targetValue: "180.00",
      progressValue: "84.00",
      deadline: day(16),
      status: "active",
      notes: "Stay consistent and avoid increasing weekly load by more than 10%.",
    },
    {
      userId: demoUser.id,
      title: "Mobility streak",
      targetType: "habit",
      targetValue: "20.00",
      progressValue: "12.00",
      deadline: day(24),
      status: "active",
      notes: "Ten minutes of hips, calves, and glute activation after runs.",
    },
  ]);

  return demoUser;
}
