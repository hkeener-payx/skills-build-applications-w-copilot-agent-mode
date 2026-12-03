import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; members: string[] };

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      endpoint="/api/teams"
      dataKey="teams"
      emptyText="No teams yet."
      renderItem={(team) => {
        const memberCount = team.members.length;
        return <><strong>{team.name}</strong> · {memberCount} {memberCount === 1 ? 'member' : 'members'}</>;
      }}
    />
  );
}
