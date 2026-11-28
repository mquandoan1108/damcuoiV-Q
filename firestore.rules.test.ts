// Phase 0 Security Rules Verification Specification for Đám Cưới Tụi Mình
// Evaluates the Dirty Dozen adversarial payloads against firestore.rules invariants.

export const DIRTY_DOZEN_SCENARIOS = [
  { id: 1, name: 'Unauthenticated read on plan', op: 'get', path: '/plans/damcuoi-quan-vy', auth: null, expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email create on plan', op: 'create', path: '/plans/damcuoi-quan-vy', auth: { uid: 'u1', email: 'u1@example.com', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Stranger get on plan', op: 'get', path: '/plans/damcuoi-quan-vy', auth: { uid: 'stranger', email: 's@example.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Stranger list on plans or boards', op: 'list', path: '/plans/damcuoi-quan-vy/boards', auth: { uid: 'stranger', email: 's@example.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Owner spoofing on create', op: 'create', path: '/plans/p2', payload: { ownerUid: 'victim' }, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field injection on plan', op: 'create', path: '/plans/p2', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Collaborator mutating immutable ownerUid', op: 'update', path: '/plans/damcuoi-quan-vy', payload: { ownerUid: 'attacker' }, expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Join member with inactive/missing token or mismatched emailInvite', op: 'create', path: '/plans/damcuoi-quan-vy/members/attacker', payload: { tokenUsed: 'fake_token', role: 'editor' }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Privilege escalation joining as owner', op: 'create', path: '/plans/damcuoi-quan-vy/members/attacker', payload: { tokenUsed: 'valid_token', role: 'owner' }, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized items array (>300) on budget board', op: 'update', path: '/plans/damcuoi-quan-vy/boards/budget', payload: { itemsCount: 301 }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Collaborator revoking shareToken or creating emailInvite', op: 'update', path: '/plans/damcuoi-quan-vy/shareTokens/tok12345', payload: { active: false }, expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Invalid path ID injection', op: 'get', path: '/plans/bad$id!', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Non-owner reading or listing another user emailInvite', op: 'list', path: '/plans/damcuoi-quan-vy/emailInvites', auth: { uid: 'stranger', email: 's@example.com', email_verified: true }, expected: 'PERMISSION_DENIED' },
];
