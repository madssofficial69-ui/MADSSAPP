# MADSSAPP Stage 1 Security Specification

## 1. Data Invariants
1. **No Self-Assigned Teacher Role**: Every client-created `/users/{uid}` document MUST have `role == 'student'`, and `role` is immutable via client updates. Only the Firebase Console owner can promote a user to `'teacher'`.
2. **PII Isolation (Zero Email/Phone Exposure)**: Emails live strictly in `/userPrivate/{uid}` (readable/writable only by `request.auth.uid == uid`). `/users/{uid}` and `/classes/{classId}/members/{uid}` never contain `email` or `phone`.
3. **Strict Class Isolation**: Students cannot read or write any document under `/classes/{classId}` unless they have a verified `/classes/{classId}/members/{uid}` record created with an active `/classCodes/{code}` matching `classId`.
4. **No Code Enumeration**: `/classCodes/{code}` permits `get` only, never `list`.
5. **Announcement Channels Are Teacher-Only**: Messages inside chats where `type == 'announcement'` can only be created by users with `role == 'teacher'` who are members of that class.
6. **Message Integrity & Document Size Cap**: `photoDataUrl` is capped at 380,000 characters (< 380 KB base64) so every Firestore document stays well under the 1 MB hard cap. `text` is capped at 1,500 characters.
7. **Immutable Identity & Timestamps**: `uid`, `createdAt`, `senderId`, `classId`, `chatId`, and `reporterId` are immutable after creation; timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Promote to Teacher on Signup**: `CREATE /users/u1` with `{ role: "teacher", ... }` -> DENIED (`role == 'student'` check).
2. **Self-Promote to Teacher via Update**: `UPDATE /users/u1` with `{ role: "teacher" }` -> DENIED (`affectedKeys()` excludes `role`).
3. **Read Another Student's Email**: `GET /userPrivate/u2` as `u1` -> DENIED (`uid == request.auth.uid`).
4. **Cross-Class Snooping**: `LIST /classes/classB/chats` as member of `classA` -> DENIED (`isClassMember('classB')` fails).
5. **Enumerate Class Codes**: `LIST /classCodes` as any user -> DENIED (`allow list: if false`).
6. **Forge Class Membership Without Code**: `CREATE /classes/classA/members/u1` with `{ joinCode: "FAKE00" }` -> DENIED (`exists(classCodes/FAKE00)` fails).
7. **Student Posts in Announcement Channel**: `CREATE /classes/classA/chats/ann1/messages/m1` as student -> DENIED (`isTeacher()` fails for `type == 'announcement'`).
8. **Spoof Message Sender**: `CREATE /classes/classA/chats/c1/messages/m1` with `senderId: "u2"` as `u1` -> DENIED (`incoming().senderId == request.auth.uid`).
9. **1MB Photo Bomb**: `CREATE /classes/classA/chats/c1/messages/m1` with `photoDataUrl` length > 380,000 -> DENIED (`size() <= 380000`).
10. **Shadow Field Injection**: `CREATE /users/u1` with extra field `{ isAdmin: true }` -> DENIED (`keys().hasOnly(...)`).
11. **Backdate Timestamp**: `CREATE /classes/classA/chats/c1/messages/m1` with client-chosen `createdAt` -> DENIED (`incoming().createdAt == request.time`).
12. **Student Reads Other Student's Safety Report**: `GET /classes/classA/reports/r2` as `u1` (not reporter, not teacher) -> DENIED.
