/**
 * Security Rules Verification Spec for HivePilot
 * Validates the Dirty Dozen adversarial payloads against firestore.rules invariants.
 */

export interface SecurityTestCase {
  id: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    collection: 'posts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Unauthenticated request must be denied by isSignedIn().',
  },
  {
    id: 'DD-02',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Unverified email token must be denied by isEmailVerified().',
  },
  {
    id: 'DD-03',
    collection: 'categories',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'ownerId mismatch with request.auth.uid must be denied.',
  },
  {
    id: 'DD-04',
    collection: 'posts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Shadow field rejected by keys().hasOnly().',
  },
  {
    id: 'DD-05',
    collection: 'posts',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Modifying ownerId rejected by affectedKeys().hasOnly() and immutability check.',
  },
  {
    id: 'DD-06',
    collection: 'posts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Non-existent categoryId rejected by exists()/get() parent check.',
  },
  {
    id: 'DD-07',
    collection: 'posts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Foreign-owned categoryId rejected by parent ownerId check.',
  },
  {
    id: 'DD-08',
    collection: 'categories',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Invalid document ID rejected by isValidId().',
  },
  {
    id: 'DD-09',
    collection: 'posts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Oversized baseContent or hashtags array rejected by size bounds.',
  },
  {
    id: 'DD-10',
    collection: 'posts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Client-forged createdAt rejected by createdAt == request.time.',
  },
  {
    id: 'DD-11',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'User enumeration blocked by allow list: if false.',
  },
  {
    id: 'DD-12',
    collection: 'agentRuns',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Updates to completed or failed agentRuns blocked by terminal state lock.',
  },
];
