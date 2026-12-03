import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; members: string[] };

function loadTeams() {
  return getJson<{ teams: Team[] }>('/api/teams').then(({ teams }) => teams);
}

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      loadItems={loadTeams}
      emptyText="No teams yet."
      renderItem={(team) => {
        const memberCount = team.members.length;
        return <><strong>{team.name}</strong> · {memberCount} {memberCount === 1 ? 'member' : 'members'}</>;
      }}
    />
  );
}
