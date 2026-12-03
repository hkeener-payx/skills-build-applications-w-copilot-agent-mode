import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    typeof teamId !== 'string' ||
    !Activity.db.base.isValidObjectId(userId) ||
    !Activity.db.base.isValidObjectId(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 400 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members: inputMembers } = input;
  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    typeof mascot !== 'string' ||
    mascot.trim().length === 0
  ) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const members = inputMembers ?? [];
  if (
    !Array.isArray(members) ||
    members.some((member) => typeof member !== 'string' || !Activity.db.base.isValidObjectId(member))
  ) {
    throw Object.assign(new Error('Invalid team members'), { status: 400 });
  }
  if (members.length > 0) {
    const existingUsers = await User.countDocuments({ _id: { $in: members } });
    if (existingUsers !== new Set(members).size) {
      throw Object.assign(new Error('A team member was not found'), { status: 400 });
    }
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members });
}

export async function getLeaderboard() {
  const teams = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1, _id: 1 } },
    {
      $lookup: {
        from: Team.collection.name,
        localField: '_id',
        foreignField: '_id',
        as: 'team',
      },
    },
    { $unwind: '$team' },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);
  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).select('_id fitnessGoal').lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).select('type').lean(),
    Workout.find().lean(),
  ]);
  const activityTypes = [...new Set(activities.map(({ type }) => type.toLowerCase()))];
  const fitnessGoal = user.fitnessGoal.toLowerCase();

  return workouts
    .map((workout) => {
      const focus = workout.focus.toLowerCase();
      const matchingActivities = activityTypes.filter((type) => type === focus);
      const matchesGoal = focus === fitnessGoal;
      return { workout, matchingActivities, matchesGoal };
    })
    .filter(({ matchingActivities, matchesGoal }) => matchesGoal || matchingActivities.length > 0)
    .sort((left, right) => Number(right.matchesGoal) - Number(left.matchesGoal))
    .map(({ workout, matchingActivities, matchesGoal }) => ({
      ...workout,
      reason: matchesGoal
        ? `Matches your ${user.fitnessGoal} fitness goal${matchingActivities.length ? ` and ${matchingActivities.join(', ')} activity` : ''}.`
        : `Matches your ${matchingActivities.join(', ')} activity.`,
    }));
}

export { User };
