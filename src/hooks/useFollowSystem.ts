import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { canModerate } from '../lib/rewards';
import { useAuth } from '../contexts/AuthContext';
import { playCorrect, playTap } from '../lib/sounds';
import {
  getFollowRequestId,
  type ClassMember,
  type FollowRequest,
  type FollowRequestStatus,
} from '../lib/types';

export interface FollowRelation {
  outgoing: 'none' | FollowRequestStatus;
  incoming: 'none' | FollowRequestStatus;
  outgoingReq: FollowRequest | null;
  incomingReq: FollowRequest | null;
  isMutualFollow: boolean;
  canInteract: boolean;
}

export interface FollowSystemState {
  incomingPending: FollowRequest[];
  outgoingPending: FollowRequest[];
  followersCountByUid: Record<string, number>;
  followingCountByUid: Record<string, number>;
  getRelation: (targetUid: string, targetRole?: string) => FollowRelation;
  canInteractWith: (targetUid: string, targetRole?: string) => boolean;
  sendFollowRequest: (target: ClassMember) => Promise<void>;
  acceptFollowRequest: (req: FollowRequest) => Promise<void>;
  declineFollowRequest: (req: FollowRequest) => Promise<void>;
  cancelOrUnfollow: (req: FollowRequest) => Promise<void>;
}

export function useFollowSystem(): FollowSystemState {
  const { authReady, firebaseUser, profile } = useAuth();
  const uid = firebaseUser?.uid ?? '';
  const classId = profile?.classId ?? '';

  const [acceptedAll, setAcceptedAll] = useState<FollowRequest[]>([]);
  const [outgoingAll, setOutgoingAll] = useState<FollowRequest[]>([]);
  const [incomingAll, setIncomingAll] = useState<FollowRequest[]>([]);

  useEffect(() => {
    if (!authReady || !uid || !classId) {
      setAcceptedAll([]);
      setOutgoingAll([]);
      setIncomingAll([]);
      return;
    }

    const baseCol = collection(db, 'classes', classId, 'followRequests');

    const unsubAccepted = onSnapshot(
      query(baseCol, where('status', '==', 'accepted'), limit(200)),
      (snap) => {
        setAcceptedAll(snap.docs.map((d) => d.data() as FollowRequest));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/followRequests`);
      }
    );

    const unsubOutgoing = onSnapshot(
      query(baseCol, where('fromUid', '==', uid), limit(100)),
      (snap) => {
        setOutgoingAll(snap.docs.map((d) => d.data() as FollowRequest));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/followRequests`);
      }
    );

    const unsubIncoming = onSnapshot(
      query(baseCol, where('toUid', '==', uid), limit(100)),
      (snap) => {
        setIncomingAll(snap.docs.map((d) => d.data() as FollowRequest));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, `classes/${classId}/followRequests`);
      }
    );

    return () => {
      unsubAccepted();
      unsubOutgoing();
      unsubIncoming();
    };
  }, [authReady, uid, classId]);

  const incomingPending = useMemo(
    () => incomingAll.filter((r) => r.status === 'pending'),
    [incomingAll]
  );

  const outgoingPending = useMemo(
    () => outgoingAll.filter((r) => r.status === 'pending'),
    [outgoingAll]
  );

  const { followersCountByUid, followingCountByUid } = useMemo(() => {
    const followers: Record<string, number> = {};
    const following: Record<string, number> = {};
    for (const r of acceptedAll) {
      if (r.status !== 'accepted') continue;
      followers[r.toUid] = (followers[r.toUid] ?? 0) + 1;
      following[r.fromUid] = (following[r.fromUid] ?? 0) + 1;
    }
    return { followersCountByUid: followers, followingCountByUid: following };
  }, [acceptedAll]);

  const outgoingByTarget = useMemo(() => {
    const map = new Map<string, FollowRequest>();
    for (const r of outgoingAll) map.set(r.toUid, r);
    return map;
  }, [outgoingAll]);

  const incomingBySender = useMemo(() => {
    const map = new Map<string, FollowRequest>();
    for (const r of incomingAll) map.set(r.fromUid, r);
    return map;
  }, [incomingAll]);

  const getRelation = useCallback(
    (targetUid: string, targetRole?: string): FollowRelation => {
      const outgoingReq = outgoingByTarget.get(targetUid) ?? null;
      const incomingReq = incomingBySender.get(targetUid) ?? null;
      const outgoing = outgoingReq?.status ?? 'none';
      const incoming = incomingReq?.status ?? 'none';
      const isMutualFollow = outgoing === 'accepted' && incoming === 'accepted';
      const canInteract =
        !targetUid ||
        targetUid === uid ||
        targetRole === 'teacher' ||
        canModerate(profile) ||
        isMutualFollow;

      return { outgoing, incoming, outgoingReq, incomingReq, isMutualFollow, canInteract };
    },
    [outgoingByTarget, incomingBySender, uid, profile?.role, profile?.isDeveloper]
  );

  const canInteractWith = useCallback(
    (targetUid: string, targetRole?: string): boolean => {
      return getRelation(targetUid, targetRole).canInteract;
    },
    [getRelation]
  );

  const sendFollowRequest = useCallback(
    async (target: ClassMember) => {
      if (!profile || !classId || !target.uid || target.uid === profile.uid) return;
      const reqId = getFollowRequestId(profile.uid, target.uid);
      const ref = doc(db, 'classes', classId, 'followRequests', reqId);
      const existing = outgoingByTarget.get(target.uid);
      try {
        if (existing && existing.status === 'declined') {
          await updateDoc(ref, {
            status: 'pending',
            updatedAt: serverTimestamp(),
          });
        } else if (!existing) {
          await setDoc(ref, {
            id: reqId,
            classId,
            fromUid: profile.uid,
            fromName: profile.displayName,
            fromAvatarId: profile.avatarId,
            fromPhotoUrl: profile.photoUrl ?? '',
            toUid: target.uid,
            toName: target.displayName,
            toAvatarId: target.avatarId,
            toPhotoUrl: target.photoUrl ?? '',
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        playTap();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `classes/${classId}/followRequests/${reqId}`);
        throw err;
      }
    },
    [profile, classId, outgoingByTarget]
  );

  const acceptFollowRequest = useCallback(
    async (req: FollowRequest) => {
      if (!classId || !uid || req.toUid !== uid) return;
      try {
        await updateDoc(doc(db, 'classes', classId, 'followRequests', req.id), {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        });
        playCorrect();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/followRequests/${req.id}`);
        throw err;
      }
    },
    [classId, uid]
  );

  const declineFollowRequest = useCallback(
    async (req: FollowRequest) => {
      if (!classId || !uid || req.toUid !== uid) return;
      try {
        await updateDoc(doc(db, 'classes', classId, 'followRequests', req.id), {
          status: 'declined',
          updatedAt: serverTimestamp(),
        });
        playTap();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `classes/${classId}/followRequests/${req.id}`);
        throw err;
      }
    },
    [classId, uid]
  );

  const cancelOrUnfollow = useCallback(
    async (req: FollowRequest) => {
      if (!classId || !uid) return;
      try {
        await deleteDoc(doc(db, 'classes', classId, 'followRequests', req.id));
        playTap();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `classes/${classId}/followRequests/${req.id}`);
        throw err;
      }
    },
    [classId, uid]
  );

  return {
    incomingPending,
    outgoingPending,
    followersCountByUid,
    followingCountByUid,
    getRelation,
    canInteractWith,
    sendFollowRequest,
    acceptFollowRequest,
    declineFollowRequest,
    cancelOrUnfollow,
  };
}
