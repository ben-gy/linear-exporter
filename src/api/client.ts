import { LinearClient } from '@linear/sdk';
import { RateLimitHandler } from './rate-limiter.js';

export interface LinearClientWrapper {
  client: LinearClient;
  rateLimiter: RateLimitHandler;
}

export async function createLinearClient(
  apiKey: string,
  onRateLimitWait?: (message: string, waitTime: number) => void
): Promise<LinearClientWrapper> {
  const rateLimiter = new RateLimitHandler(onRateLimitWait);

  const client = new LinearClient({
    apiKey,
  });

  // Verify the client works by fetching the viewer
  await client.viewer;

  return {
    client,
    rateLimiter,
  };
}

export async function getViewer(client: LinearClient) {
  const viewer = await client.viewer;
  return {
    id: viewer.id,
    name: viewer.name,
    email: viewer.email,
  };
}

export async function getTeams(client: LinearClient) {
  const teams = await client.teams();
  return teams.nodes.map((team) => ({
    id: team.id,
    name: team.name,
    key: team.key,
  }));
}

export async function getTeamWithStats(client: LinearClient, teamId: string) {
  const team = await client.team(teamId);
  const issues = await team.issues({ first: 1 });

  return {
    id: team.id,
    name: team.name,
    key: team.key,
    // Note: Linear doesn't expose total count directly, we'd need to paginate to count
  };
}
