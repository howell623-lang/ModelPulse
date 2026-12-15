import { NextRequest, NextResponse } from 'next/server';
import { getAggregatedStatus } from '../../../lib/aggregator.ts';
import type { Region, Scenario } from '../../../types/status.ts';

const VALID_SCENARIOS = new Set<Scenario>(['general', 'writing', 'coding']);
const VALID_REGIONS = new Set<Region | 'all'>(['all', 'global', 'cn']);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawScenario = searchParams.get('scenario') ?? 'general';
  const rawRegion = searchParams.get('region') ?? 'all';

  const scenario: Scenario = VALID_SCENARIOS.has(rawScenario as Scenario)
    ? (rawScenario as Scenario)
    : 'general';
  const region: Region | 'all' = VALID_REGIONS.has(rawRegion as Region | 'all')
    ? (rawRegion as Region | 'all')
    : 'all';

  const data = await getAggregatedStatus(scenario, region);
  return NextResponse.json(data, {
    status: 200,
    headers: {
      'Cache-Control': 'public, max-age=15, s-maxage=60, stale-while-revalidate=300',
      'Vercel-CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
