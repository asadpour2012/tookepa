import { Injectable } from '@nestjs/common';
import type {
  DiscoveryDataSource,
  DiscoveryVerifiedAttribution,
} from './discovery.types.js';

export interface DiscoveryAttributionRequest {
  sessionId: string;
  actorAccountId: string;
  respondentAccountId: string;
  discoverySubjectId: string;
}

/**
 * Trusted identity-resolution boundary.
 *
 * The default implementation deliberately resolves nothing.
 * A production adapter must use verified Account-to-Subject membership
 * and must never trust client-supplied identity assertions.
 */
@Injectable()
export class DiscoveryAttributionResolver {
  resolve(
    _input: DiscoveryAttributionRequest,
  ): DiscoveryVerifiedAttribution | null {
    return null;
  }
}

/**
 * The resolver contract intentionally permits explicit source types.
 * The profile mapper applies additional restrictions before creating Claims.
 */
export type ResolvableDiscoverySource = Exclude<
  DiscoveryDataSource,
  'UNKNOWN'
>;