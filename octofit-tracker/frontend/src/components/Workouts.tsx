import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason?: string };

function loadWorkouts() {
  const userEmail = encodeURIComponent('mona@example.com');
  return getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${userEmail}`)
    .then(({ suggestions }) => suggestions);
}

export default function Workouts() {
  return (
    <CapabilityCard<Workout>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loadItems={loadWorkouts}
      emptyText="No workout suggestions yet."
      renderItem={(workout) => <><strong>{workout.title}</strong>{workout.reason && <> · {workout.reason}</>}</>}
    />
  );
}
