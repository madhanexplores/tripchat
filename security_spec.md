# Security Specification (TDD)

This document outlines the security framework for user profiles, trips, chats, and messages in our Firestore setup.

## 1. Data Invariants

1. **User Identity Invariant**: A user profile document (`/users/{userId}`) can only be created or modified by the authenticated owner (`request.auth.uid == userId`). Owners cannot modify immutable settings.
2. **Trip Access Invariant**: Trips (`/trips/{tripId}`) can only be accessed (read or written) by authenticated users, and they must be explicitly enrolled in the `members` array of the trip.
3. **Chat Authorization Invariant**: A chat room (`/chats/{chatId}`) can only be viewed or modified by authenticated users listed inside the chat's `members` array.
4. **Message Integrity Invariant**: A chat message (`/messages/{messageId}`) can only be appended if the sender is a member of the target chat room. The sender ID of the payload MUST match the sender's authenticated UID.

---

## 2. The "Dirty Dozen" Malicious Payloads

The following 12 payloads represent malicious attempts to bypass identity boundaries, hijack state, or poison fields. Our `firestore.rules` must explicitly block these attempts with `PERMISSION_DENIED`.

### Pillar 1 & 6: Identity Spoofing (Users and Profiles)
1. **P1: Profile Hijack (Create)**: Create user profile with custom high-privilege UID.
   * *Payload*: `{ "id": "admin_user", "username": "false_admin", "displayName": "Sneaky Bob", "email": "bob@attack.io" }` sent to `/users/other_user_id` by user `attacker_uid`.
2. **P2: Self-Assigned Stats (Update)**: A user attempts to update their travel distance or expense balance by millions of kilometers.
   * *Payload*: `{ "totalDistance": 9999999, "totalExpenses": 9999999 }` sent to `/users/attacker_uid`.
3. **P3: Stealth Profile Swap (Update)**: Attempting to modify another user's email or username fields.
   * *Payload*: `{ "email": "attacker@victim.com" }` sent to `/users/victim_user_id` by user `attacker_uid`.

### Pillar 1 & 4: Trip Hijacking & Private Scraping
4. **P4: Uninvited Member (Update)**: A non-member attempts to append themselves into a private trip's `members` list.
   * *Payload*: Adding `"attacker_uid"` into `/trips/active_alpine_trip/members` without being a authorized existing member.
5. **P5: Foreign Trip Creation**: Authenticated user attempts to create a Trip where they are not even listed as a member in order to bypass access rules.
   * *Payload*: `{ "id": "evil_trip", "name": "Fake Alpine Vacation", "destination": "Lucerne", "members": ["victim_uid"], "status": "active", "createdAt": "request.time" }` sent by user `attacker_uid`.
6. **P6: Private Data Scraping (List/Get)**: Attempting to retrieve all active trip documents without filtering by user members.
   * *Attack*: Requesting all `/trips` documents where user is not in `members`.

### Pillar 3 & 5: Value Poisoning & Denial of Wallet
7. **P7: ID Poisoning**: Injected junk characters in IDs to trigger massive index bloating.
   * *Attack*: Attempting to write to `/trips/some-massive-junk-identifier-containing-special-characters-!!-$%-*`
8. **P8: Payload Bloating**: Injected 1MB field string into messages or notes.
   * *Payload*: `{ "content": "<1MB of character trash>" }` sent to `/messages/msg123`.

### Pillar 7 & 8: Chat & Message Spoofing
9. **P9: Message Sender Spoofing**: Attempt to post a chat message on behalf of a famous or trusted user.
   * *Payload*: `{ "id": "msg_001", "chatId": "chat_swiss", "senderId": "user_alice", "senderName": "Alice Rover", "content": "Send me your password!", "type": "text" }` sent by user `attacker_uid`.
10. **P10: Eavesdropping on Chats (Get)**: Non-member user requesting detailed message history of a chat room they don't belong to.
    * *Attack*: Get `/chats/room_for_alice_and_bob` by user `attacker_uid`.
11. **P11: Group Chat Infiltration**: Forcing membership in a closed chat room.
    * *Payload*: Adding `"attacker_uid"` to `/chats/group_lucerne/members` by non-member.
12. **P12: Temporal Spoofing**: Forged creation timestamp to manipulate listing sequences.
    * *Payload*: `{ "createdAt": "2020-01-01T00:00:00Z" }` (manipulated clock) sent on message creation.

---

## 3. Test Runner Design (`firestore.rules.test.ts`)

A simulated test verification structure running in `@firebase/rules-unit-testing` logic:

```typescript
import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'inspired-tape-pg02f',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
      host: 'localhost',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe('Firestore Security Rules Verification', () => {
  test('P1: Profile hijacker is rejected', async () => {
    const unauthedDb = testEnv.authenticatedContext('attacker_uid').firestore();
    await assertFails(
      setDoc(doc(unauthedDb, 'users/other_user_id'), {
        id: 'other_user_id',
        username: 'hijacked_user',
        displayName: 'Victim User',
        email: 'victim@tripchat.io'
      })
    );
  });

  test('P5: Foreign Trip creation is rejected', async () => {
    const db = testEnv.authenticatedContext('attacker_uid').firestore();
    await assertFails(
      setDoc(doc(db, 'trips/evil_trip'), {
        id: 'evil_trip',
        name: 'Evil Hack Trip',
        destination: 'Unknown',
        members: ['victim_uid'], // Attacker omitted themself
        status: 'active',
        createdAt: serverTimestamp()
      })
    );
  });

  test('P9: Message Spoofing is blocked', async () => {
    const db = testEnv.authenticatedContext('attacker_uid').firestore();
    await assertFails(
      setDoc(doc(db, 'messages/spoofed_msg'), {
        id: 'spoofed_msg',
        chatId: 'chat_swiss',
        senderId: 'user_alice', // Spoofed sender
        senderName: 'Alice Rover',
        content: 'Malicious content',
        type: 'text',
        createdAt: serverTimestamp()
      })
    );
  });
});
```
