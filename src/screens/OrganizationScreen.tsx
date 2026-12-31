import React, { useEffect, useMemo, useState } from 'react';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Megaphone,
  Pin,
  Plus,
  Send,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  generateClassCode,
  generateId,
  getTodayDateKey,
  type AttendanceStatus,
  type OrgAnnouncement,
  type OrgAssignment,
  type OrgAttendance,
  type Organization,
  type OrgCodeDoc,
  type OrgMember,
  type OrgRole,
  type OrgSubmission,
  type OrgTimetableSlot,
  type UserProfile,
  type WeekdayKey,
} from '../lib/types';
import { AvatarBadge } from '../components/AvatarBadge';
import { MemberBadgeChips } from '../components/DeveloperBadge';
import { playBadgeUnlock, playSuccessFanfare, playSwitch, playTap } from '../lib/sounds';

type OrgSubTab = 'overview' | 'work' | 'people' | 'announcements' | 'attendance' | 'timetable';

const SCHOOL_TYPES = ['High School', 'Middle School', 'Primary School', 'College / Univ', 'Coaching Center', 'Study Club'];
const ORG_SUBJECTS = [
  'Math', 'Science', 'English', 'History', 'Geography', 'Coding', 'Physics', 'Chemistry',
  'Biology', 'Computer Science', 'Astronomy', 'Economics', 'Civics', 'Art & Music',
  'World Languages', 'Logic & Puzzles', 'General Knowledge', 'Sports / PE',
];
const WEEKDAYS: WeekdayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function OrganizationScreen() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';

  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [subTab, setSubTab] = useState<OrgSubTab>('overview');
  const [loadingOrgs, setLoadingOrgs] = useState(true);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Create / Join forms
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createType, setCreateType] = useState('High School');
  const [createDesc, setCreateDesc] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);

  // Selected org subcollections
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [assignments, setAssignments] = useState<OrgAssignment[]>([]);
  const [announcements, setAnnouncements] = useState<OrgAnnouncement[]>([]);
  const [timetable, setTimetable] = useState<OrgTimetableSlot[]>([]);
  const [attendanceDate, setAttendanceDate] = useState<string>(() => getTodayDateKey());
  const [attendanceDoc, setAttendanceDoc] = useState<OrgAttendance | null>(null);
  const [draftAttendance, setDraftAttendance] = useState<Record<string, AttendanceStatus>>({});

  // Add student by exact User ID
  const [addStudentUid, setAddStudentUid] = useState('');
  const [addStudentRole, setAddStudentRole] = useState<'student' | 'teacher'>('student');
  const [addStudentGrade, setAddStudentGrade] = useState('');
  const [addStudentRoll, setAddStudentRoll] = useState('');
  const [addBusy, setAddBusy] = useState(false);

  // New assignment form
  const [workTitle, setWorkTitle] = useState('');
  const [workSubject, setWorkSubject] = useState('Math');
  const [workDue, setWorkDue] = useState('');
  const [workGrade, setWorkGrade] = useState('All Grades');
  const [workPoints, setWorkPoints] = useState(100);
  const [workDetails, setWorkDetails] = useState('');
  const [workBusy, setWorkBusy] = useState(false);

  // Submission / Grading modal state
  const [activeAssignment, setActiveAssignment] = useState<OrgAssignment | null>(null);
  const [submissions, setSubmissions] = useState<OrgSubmission[]>([]);
  const [mySubmissionText, setMySubmissionText] = useState('');
  const [submittingWork, setSubmittingWork] = useState(false);
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(false);
  const [annBusy, setAnnBusy] = useState(false);

  // Timetable form
  const [ttDay, setTtDay] = useState<WeekdayKey>('Mon');
  const [ttStart, setTtStart] = useState('09:00');
  const [ttEnd, setTtEnd] = useState('09:45');
  const [ttSubject, setTtSubject] = useState('Math');
  const [ttRoom, setTtRoom] = useState('Room 101');
  const [ttTeacher, setTtTeacher] = useState('');
  const [ttBusy, setTtBusy] = useState(false);

  const flash = (ok: boolean, text: string) => {
    setNotice({ ok, text });
    window.setTimeout(() => setNotice(null), 3200);
  };

  // Load user's organizations (bounded single query)
  useEffect(() => {
    if (!uid) return;
    setLoadingOrgs(true);
    const q = query(
      collection(db, 'organizations'),
      where('memberIds', 'array-contains', uid),
      limit(20)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Organization);
        setOrgs(list);
        setSelectedOrgId((prev) => {
          if (prev && list.some((o) => o.id === prev)) return prev;
          return list[0]?.id ?? '';
        });
        setLoadingOrgs(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'organizations');
        setLoadingOrgs(false);
      }
    );
    return unsub;
  }, [uid]);

  const activeOrg = useMemo(
    () => orgs.find((o) => o.id === selectedOrgId) ?? null,
    [orgs, selectedOrgId]
  );

  // Load subcollections for selected organization
  useEffect(() => {
    if (!selectedOrgId) {
      setMembers([]);
      setAssignments([]);
      setAnnouncements([]);
      setTimetable([]);
      return;
    }

    const unsubMembers = onSnapshot(
      query(collection(db, 'organizations', selectedOrgId, 'members'), limit(150)),
      (snap) => setMembers(snap.docs.map((d) => d.data() as OrgMember)),
      (err) => handleFirestoreError(err, OperationType.LIST, `organizations/${selectedOrgId}/members`)
    );

    const unsubWork = onSnapshot(
      query(collection(db, 'organizations', selectedOrgId, 'assignments'), orderBy('createdAt', 'desc'), limit(60)),
      (snap) => setAssignments(snap.docs.map((d) => d.data() as OrgAssignment)),
      () => {}
    );

    const unsubAnn = onSnapshot(
      query(collection(db, 'organizations', selectedOrgId, 'announcements'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => setAnnouncements(snap.docs.map((d) => d.data() as OrgAnnouncement)),
      () => {}
    );

    const unsubTt = onSnapshot(
      query(collection(db, 'organizations', selectedOrgId, 'timetable'), limit(80)),
      (snap) => setTimetable(snap.docs.map((d) => d.data() as OrgTimetableSlot)),
      () => {}
    );

    return () => {
      unsubMembers();
      unsubWork();
      unsubAnn();
      unsubTt();
    };
  }, [selectedOrgId]);

  // Load daily attendance doc
  useEffect(() => {
    if (!selectedOrgId || !attendanceDate) return;
    const unsub = onSnapshot(
      doc(db, 'organizations', selectedOrgId, 'attendance', attendanceDate),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as OrgAttendance;
          setAttendanceDoc(data);
          setDraftAttendance(data.records ?? {});
        } else {
          setAttendanceDoc(null);
          setDraftAttendance({});
        }
      },
      () => {}
    );
    return unsub;
  }, [selectedOrgId, attendanceDate]);

  const myMember = useMemo(() => members.find((m) => m.uid === uid) ?? null, [members, uid]);
  const myRole: OrgRole = activeOrg?.ownerId === uid ? 'owner' : (myMember?.role ?? 'student');
  const isStaff = myRole === 'owner' || myRole === 'teacher';

  // Load submissions for opened assignment (staff sees all, student sees only their own)
  useEffect(() => {
    if (!selectedOrgId || !activeAssignment) {
      setSubmissions([]);
      return;
    }
    if (isStaff) {
      const unsub = onSnapshot(
        query(
          collection(db, 'organizations', selectedOrgId, 'assignments', activeAssignment.id, 'submissions'),
          limit(120)
        ),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as OrgSubmission);
          setSubmissions(list);
          const mine = list.find((s) => s.uid === uid);
          if (mine) setMySubmissionText(mine.responseText);
        },
        () => {}
      );
      return unsub;
    }
    const unsubOwn = onSnapshot(
      doc(db, 'organizations', selectedOrgId, 'assignments', activeAssignment.id, 'submissions', uid),
      (snap) => {
        if (snap.exists()) {
          const mine = snap.data() as OrgSubmission;
          setSubmissions([mine]);
          setMySubmissionText(mine.responseText);
        } else {
          setSubmissions([]);
        }
      },
      () => {}
    );
    return unsubOwn;
  }, [selectedOrgId, activeAssignment, uid, isStaff]);

  const students = useMemo(() => members.filter((m) => m.role === 'student'), [members]);
  const staff = useMemo(() => members.filter((m) => m.role !== 'student'), [members]);

  const attendancePresentCount = useMemo(() => {
    const vals = Object.values(attendanceDoc?.records ?? {});
    return vals.filter((v) => v === 'present' || v === 'late').length;
  }, [attendanceDoc]);
  const attendancePct =
    students.length > 0 && attendanceDoc
      ? Math.round((attendancePresentCount / Math.max(1, Object.keys(attendanceDoc.records ?? {}).length)) * 100)
      : null;

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !createName.trim()) return;
    setCreateBusy(true);
    try {
      const orgId = generateId('org');
      const joinCode = `S${generateClassCode().slice(0, 5)}`;
      const now = serverTimestamp();
      const batch = writeBatch(db);
      batch.set(doc(db, 'organizations', orgId), {
        id: orgId,
        name: createName.trim().slice(0, 70),
        schoolType: createType,
        description: createDesc.trim().slice(0, 200),
        joinCode,
        ownerId: uid,
        ownerName: profile.displayName,
        memberIds: [uid],
        memberCount: 1,
        createdAt: now,
        updatedAt: now,
      });
      batch.set(doc(db, 'orgCodes', joinCode), {
        code: joinCode,
        orgId,
        name: createName.trim().slice(0, 70),
        ownerId: uid,
        active: true,
        createdAt: now,
      });
      batch.set(doc(db, 'organizations', orgId, 'members', uid), {
        uid,
        displayName: profile.displayName,
        avatarId: profile.avatarId,
        photoUrl: profile.photoUrl ?? '',
        role: 'owner',
        isDeveloper: Boolean(profile.isDeveloper || profile.equippedBadge === 'developer'),
        joinedAt: now,
      });
      await batch.commit();
      setSelectedOrgId(orgId);
      setCreateName('');
      setCreateDesc('');
      setShowCreate(false);
      setSubTab('overview');
      playBadgeUnlock();
      flash(true, `Organization created! Share code ${joinCode} with students.`);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, 'organizations');
      flash(false, info.error || 'Could not create organization.');
    } finally {
      setCreateBusy(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const code = joinCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4 || code.length > 12) {
      flash(false, 'Enter a valid 4–12 character school join code.');
      return;
    }
    setJoinBusy(true);
    try {
      const codeSnap = await getDoc(doc(db, 'orgCodes', code));
      if (!codeSnap.exists()) {
        flash(false, 'Organization code not found.');
        return;
      }
      const codeData = codeSnap.data() as OrgCodeDoc;
      if (!codeData.active) {
        flash(false, 'That organization code is inactive.');
        return;
      }
      const orgRef = doc(db, 'organizations', codeData.orgId);
      const orgSnap = await getDoc(orgRef);
      const currentCount = orgSnap.exists() ? ((orgSnap.data() as Organization).memberCount ?? 1) : 1;
      const batch = writeBatch(db);
      batch.set(doc(db, 'organizations', codeData.orgId, 'members', uid), {
        uid,
        displayName: profile.displayName,
        avatarId: profile.avatarId,
        photoUrl: profile.photoUrl ?? '',
        role: 'student',
        grade: profile.grade || '',
        section: profile.section || '',
        isDeveloper: Boolean(profile.isDeveloper || profile.equippedBadge === 'developer'),
        joinedAt: serverTimestamp(),
      });
      batch.update(orgRef, {
        memberIds: arrayUnion(uid),
        memberCount: currentCount + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setSelectedOrgId(codeData.orgId);
      setJoinCodeInput('');
      setSubTab('overview');
      playSuccessFanfare();
      flash(true, `Joined ${codeData.name}!`);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.WRITE, 'orgCodes');
      flash(false, info.error || 'Could not join organization.');
    } finally {
      setJoinBusy(false);
    }
  };

  const handleAddStudentByUid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !isStaff) return;
    const targetUid = addStudentUid.trim();
    if (!targetUid) return;
    setAddBusy(true);
    try {
      const userSnap = await getDoc(doc(db, 'users', targetUid));
      if (!userSnap.exists()) {
        flash(false, 'No MADSSAPP user found with that exact User ID.');
        return;
      }
      const target = userSnap.data() as UserProfile;
      if (activeOrg.memberIds.includes(target.uid)) {
        flash(false, `${target.displayName} is already in this organization.`);
        return;
      }
      const batch = writeBatch(db);
      batch.set(doc(db, 'organizations', activeOrg.id, 'members', target.uid), {
        uid: target.uid,
        displayName: target.displayName,
        avatarId: target.avatarId,
        photoUrl: target.photoUrl ?? '',
        role: addStudentRole,
        grade: addStudentGrade.trim().slice(0, 20) || target.grade || '',
        rollNo: addStudentRoll.trim().slice(0, 16),
        isDeveloper: Boolean(target.isDeveloper || target.equippedBadge === 'developer'),
        joinedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'organizations', activeOrg.id), {
        memberIds: arrayUnion(target.uid),
        memberCount: (activeOrg.memberCount ?? members.length) + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setAddStudentUid('');
      setAddStudentRoll('');
      playSuccessFanfare();
      flash(true, `Added ${target.displayName} as ${addStudentRole}!`);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.WRITE, `organizations/${activeOrg.id}/members`);
      flash(false, info.error || 'Could not add member.');
    } finally {
      setAddBusy(false);
    }
  };

  const handleToggleRole = async (m: OrgMember) => {
    if (!activeOrg || myRole !== 'owner' || m.uid === activeOrg.ownerId) return;
    const nextRole: OrgRole = m.role === 'teacher' ? 'student' : 'teacher';
    try {
      await updateDoc(doc(db, 'organizations', activeOrg.id, 'members', m.uid), { role: nextRole });
      playSwitch();
      flash(true, `${m.displayName} is now a ${nextRole}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `organizations/${activeOrg.id}/members/${m.uid}`);
    }
  };

  const handleRemoveMember = async (m: OrgMember) => {
    if (!activeOrg || !isStaff || m.uid === activeOrg.ownerId) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'organizations', activeOrg.id, 'members', m.uid));
      batch.update(doc(db, 'organizations', activeOrg.id), {
        memberIds: arrayRemove(m.uid),
        memberCount: Math.max(1, (activeOrg.memberCount ?? members.length) - 1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      flash(true, `Removed ${m.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `organizations/${activeOrg.id}/members/${m.uid}`);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !profile || !isStaff || !workTitle.trim()) return;
    setWorkBusy(true);
    try {
      const id = generateId('hw');
      await setDoc(doc(db, 'organizations', activeOrg.id, 'assignments', id), {
        id,
        title: workTitle.trim().slice(0, 90),
        subject: workSubject,
        details: workDetails.trim().slice(0, 600),
        dueDate: workDue || getTodayDateKey(),
        targetGrade: workGrade.trim().slice(0, 24) || 'All Grades',
        maxPoints: Math.max(10, Math.min(500, Number(workPoints) || 100)),
        authorId: uid,
        authorName: profile.displayName,
        createdAt: serverTimestamp(),
      });
      setWorkTitle('');
      setWorkDetails('');
      playSuccessFanfare();
      flash(true, 'Schoolwork assigned to organization!');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, `organizations/${activeOrg.id}/assignments`);
      flash(false, info.error || 'Could not post assignment.');
    } finally {
      setWorkBusy(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!activeOrg || !isStaff) return;
    try {
      await deleteDoc(doc(db, 'organizations', activeOrg.id, 'assignments', id));
      if (activeAssignment?.id === id) setActiveAssignment(null);
      flash(true, 'Assignment deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `organizations/${activeOrg.id}/assignments/${id}`);
    }
  };

  const handleSubmitWork = async () => {
    if (!activeOrg || !activeAssignment || !profile || !mySubmissionText.trim()) return;
    setSubmittingWork(true);
    try {
      await setDoc(
        doc(db, 'organizations', activeOrg.id, 'assignments', activeAssignment.id, 'submissions', uid),
        {
          uid,
          studentName: profile.displayName,
          status: 'submitted',
          responseText: mySubmissionText.trim().slice(0, 1200),
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }
      );
      playSuccessFanfare();
      flash(true, 'Schoolwork submitted!');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.WRITE, 'submissions');
      flash(false, info.error || 'Could not submit work.');
    } finally {
      setSubmittingWork(false);
    }
  };

  const handleGradeSubmission = async (sub: OrgSubmission) => {
    if (!activeOrg || !activeAssignment || !isStaff) return;
    const draft = gradeInputs[sub.uid] ?? { score: String(sub.score ?? ''), feedback: sub.feedback ?? '' };
    const numScore = Math.max(0, Math.min(activeAssignment.maxPoints, Number(draft.score) || 0));
    try {
      await updateDoc(
        doc(db, 'organizations', activeOrg.id, 'assignments', activeAssignment.id, 'submissions', sub.uid),
        {
          status: 'graded',
          score: numScore,
          feedback: draft.feedback.trim().slice(0, 300),
          updatedAt: serverTimestamp(),
        }
      );
      playTap();
      flash(true, `Graded ${sub.studentName}: ${numScore}/${activeAssignment.maxPoints}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'submissions');
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !profile || !isStaff || !annTitle.trim()) return;
    setAnnBusy(true);
    try {
      const id = generateId('ann');
      await setDoc(doc(db, 'organizations', activeOrg.id, 'announcements', id), {
        id,
        title: annTitle.trim().slice(0, 90),
        body: annBody.trim().slice(0, 600),
        pinned: annPinned,
        authorId: uid,
        authorName: profile.displayName,
        createdAt: serverTimestamp(),
      });
      setAnnTitle('');
      setAnnBody('');
      setAnnPinned(false);
      playSuccessFanfare();
      flash(true, 'School announcement posted!');
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.CREATE, 'announcements');
      flash(false, info.error || 'Could not post announcement.');
    } finally {
      setAnnBusy(false);
    }
  };

  const handleSaveAttendance = async () => {
    if (!activeOrg || !isStaff) return;
    try {
      await setDoc(doc(db, 'organizations', activeOrg.id, 'attendance', attendanceDate), {
        dateKey: attendanceDate,
        records: draftAttendance,
        markedBy: uid,
        updatedAt: serverTimestamp(),
      });
      playSuccessFanfare();
      flash(true, `Attendance saved for ${attendanceDate}!`);
    } catch (err) {
      const info = handleFirestoreError(err, OperationType.WRITE, 'attendance');
      flash(false, info.error || 'Could not save attendance.');
    }
  };

  const handleAddTimetableSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !isStaff) return;
    setTtBusy(true);
    try {
      const id = generateId('tt');
      await setDoc(doc(db, 'organizations', activeOrg.id, 'timetable', id), {
        id,
        day: ttDay,
        startTime: ttStart,
        endTime: ttEnd,
        subject: ttSubject,
        teacherName: ttTeacher.trim().slice(0, 40) || profile?.displayName || 'Teacher',
        room: ttRoom.trim().slice(0, 24) || 'Room 101',
        createdAt: serverTimestamp(),
      });
      setTtTeacher('');
      playTap();
      flash(true, 'Period added to school timetable.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'timetable');
    } finally {
      setTtBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-gradient-to-br from-indigo-700 via-blue-700 to-teal-600 p-5 text-white shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
            <Building2 className="h-3.5 w-3.5" /> School Organization Hub
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight">Organization</h1>
          <p className="text-xs text-indigo-100">
            Create your school, add students by ID or join code, assign homework, grade work, mark attendance &amp; timetable.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-white px-4 text-xs font-extrabold text-indigo-700 shadow-sm hover:bg-indigo-50"
          >
            <Plus className="h-4 w-4" /> Create School
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${
            notice.ok
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900'
              : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900'
          }`}
        >
          {notice.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
          {notice.text}
        </div>
      )}

      {/* Join & Create Controls */}
      <div className="grid gap-3 md:grid-cols-2">
        <form
          onSubmit={handleJoinByCode}
          className="flex items-center gap-2 rounded-3xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
        >
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            placeholder="Enter School Join Code (e.g. SABCD2)"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold uppercase tracking-wider outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            disabled={joinBusy}
            className="min-h-[38px] shrink-0 rounded-xl bg-teal-600 px-4 text-xs font-extrabold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {joinBusy ? 'Joining...' : 'Join Org'}
          </button>
        </form>

        {orgs.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto rounded-3xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
            {orgs.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  playSwitch();
                  setSelectedOrgId(o.id);
                }}
                className={`shrink-0 rounded-2xl px-3.5 py-2 text-xs font-bold transition ${
                  o.id === selectedOrgId
                    ? 'madss-gradient text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {o.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create Organization Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateOrg}
          className="space-y-3 rounded-3xl border border-indigo-200 bg-white p-5 shadow-sm dark:border-indigo-900/60 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-extrabold">Create New School Organization</h2>
            <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="School / Organization Name"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={createType}
              onChange={(e) => setCreateType(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-800"
            >
              {SCHOOL_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={createDesc}
            onChange={(e) => setCreateDesc(e.target.value)}
            placeholder="Short description, campus motto, or class info..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            disabled={createBusy}
            className="min-h-[42px] rounded-2xl madss-gradient px-5 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
          >
            {createBusy ? 'Creating...' : 'Create Organization & Generate Join Code'}
          </button>
        </form>
      )}

      {/* Empty State */}
      {loadingOrgs ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Loading your school organizations...
        </div>
      ) : !activeOrg ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Building2 className="mx-auto h-10 w-10 text-indigo-400" />
          <h2 className="mt-3 font-display text-lg font-extrabold">No Organization Yet</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
            Create your school organization to add students, assign homework, grade submissions, mark attendance, and share timetables—or enter a join code above to join your school!
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="mt-4 inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl madss-gradient px-5 text-xs font-extrabold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" /> Create Your First Organization
          </button>
        </div>
      ) : (
        <>
          {/* Selected Org Banner & Sub-Tabs */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-extrabold">{activeOrg.name}</h2>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {activeOrg.schoolType}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold capitalize text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <Shield className="h-3 w-3" /> {myRole}
                  </span>
                </div>
                {activeOrg.description && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{activeOrg.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeOrg.joinCode).catch(() => {});
                  setCopiedCode(true);
                  playTap();
                  window.setTimeout(() => setCopiedCode(false), 1600);
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
              >
                <span>Code: {activeOrg.joinCode}</span>
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {(
                [
                  { id: 'overview', label: 'Overview', icon: Building2 },
                  { id: 'work', label: `Schoolwork (${assignments.length})`, icon: BookOpen },
                  { id: 'people', label: `People (${members.length})`, icon: Users },
                  { id: 'announcements', label: `Notices (${announcements.length})`, icon: Megaphone },
                  { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
                  { id: 'timetable', label: 'Timetable', icon: CalendarClock },
                ] as { id: OrgSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playSwitch();
                      setSubTab(t.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      subTab === t.id
                        ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* OVERVIEW */}
          {subTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-bold text-slate-500">Students</p>
                  <p className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">{students.length}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-bold text-slate-500">Staff / Teachers</p>
                  <p className="mt-1 text-2xl font-extrabold text-teal-600 dark:text-teal-400">{staff.length}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-bold text-slate-500">Schoolwork</p>
                  <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-400">{assignments.length}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-[11px] font-bold text-slate-500">Today Attendance</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {attendancePct !== null ? `${attendancePct}%` : '—'}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="text-sm font-extrabold">Latest Schoolwork</h3>
                  {assignments.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No assignments posted yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {assignments.slice(0, 4).map((a) => (
                        <li
                          key={a.id}
                          onClick={() => {
                            setSubTab('work');
                            setActiveAssignment(a);
                          }}
                          className="cursor-pointer rounded-2xl bg-slate-50 p-3 hover:bg-indigo-50/70 dark:bg-slate-800/70"
                        >
                          <p className="text-xs font-extrabold">{a.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {a.subject} · Due {a.dueDate} · {a.maxPoints} pts
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="text-sm font-extrabold">School Notices</h3>
                  {announcements.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">No school notices yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {announcements.slice(0, 4).map((n) => (
                        <li key={n.id} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                          <div className="flex items-center gap-1.5">
                            {n.pinned && <Pin className="h-3 w-3 text-amber-500" />}
                            <p className="text-xs font-extrabold">{n.title}</p>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{n.body}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SCHOOLWORK / ASSIGNMENTS */}
          {subTab === 'work' && (
            <div className="space-y-4">
              {isStaff && (
                <form
                  onSubmit={handleCreateAssignment}
                  className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h3 className="text-sm font-extrabold">Assign New Schoolwork</h3>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <input
                      type="text"
                      required
                      value={workTitle}
                      onChange={(e) => setWorkTitle(e.target.value)}
                      placeholder="Assignment title..."
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none sm:col-span-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                    <select
                      value={workSubject}
                      onChange={(e) => setWorkSubject(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    >
                      {ORG_SUBJECTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={workDue}
                      onChange={(e) => setWorkDue(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      type="text"
                      value={workGrade}
                      onChange={(e) => setWorkGrade(e.target.value)}
                      placeholder="Target Grade (e.g. Grade 8A)"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <input
                      type="number"
                      min={10}
                      max={500}
                      value={workPoints}
                      onChange={(e) => setWorkPoints(Number(e.target.value))}
                      placeholder="Max Points"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="submit"
                      disabled={workBusy}
                      className="rounded-xl madss-gradient px-4 py-2 text-xs font-extrabold text-white shadow-sm disabled:opacity-50"
                    >
                      {workBusy ? 'Posting...' : '+ Assign Schoolwork'}
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={workDetails}
                    onChange={(e) => setWorkDetails(e.target.value)}
                    placeholder="Instructions, chapters, questions, or links..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800"
                  />
                </form>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {assignments.length === 0 ? (
                  <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 md:col-span-2 dark:border-slate-700 dark:bg-slate-900">
                    No schoolwork assigned yet.
                  </p>
                ) : (
                  assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {a.subject}
                            </span>
                            <h4 className="mt-1.5 text-sm font-extrabold">{a.title}</h4>
                          </div>
                          {isStaff && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAssignment(a.id)}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        {a.details && (
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {a.details}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                        <span className="font-semibold text-slate-500">
                          Due {a.dueDate} · {a.targetGrade} · {a.maxPoints} pts
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveAssignment(a);
                            setMySubmissionText('');
                          }}
                          className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                        >
                          {isStaff ? 'View & Grade' : 'Submit Work'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Assignment Submission / Grading Modal */}
              {activeAssignment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                  <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                          {activeAssignment.subject} · {activeAssignment.maxPoints} pts
                        </p>
                        <h3 className="font-display text-lg font-extrabold">{activeAssignment.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveAssignment(null)}
                        className="rounded-xl bg-slate-100 p-1.5 dark:bg-slate-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {activeAssignment.details && (
                      <p className="mt-2 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                        {activeAssignment.details}
                      </p>
                    )}

                    {/* Student submit view */}
                    {!isStaff && (
                      <div className="mt-4 space-y-2.5">
                        {submissions.find((s) => s.uid === uid)?.status === 'graded' && (
                          <div className="rounded-2xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                            <p className="font-extrabold">
                              Graded: {submissions.find((s) => s.uid === uid)?.score}/{activeAssignment.maxPoints}
                            </p>
                            {submissions.find((s) => s.uid === uid)?.feedback && (
                              <p className="mt-0.5">{submissions.find((s) => s.uid === uid)?.feedback}</p>
                            )}
                          </div>
                        )}
                        <textarea
                          rows={4}
                          value={mySubmissionText}
                          onChange={(e) => setMySubmissionText(e.target.value)}
                          placeholder="Write your homework answer, summary, or Google Doc note..."
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none dark:border-slate-700 dark:bg-slate-800"
                        />
                        <button
                          type="button"
                          disabled={submittingWork || !mySubmissionText.trim()}
                          onClick={handleSubmitWork}
                          className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl madss-gradient text-xs font-extrabold text-white disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {submittingWork ? 'Submitting...' : 'Submit Schoolwork'}
                        </button>
                      </div>
                    )}

                    {/* Staff grading view */}
                    {isStaff && (
                      <div className="mt-4 space-y-3">
                        <p className="text-xs font-bold text-slate-500">
                          Student Submissions ({submissions.length})
                        </p>
                        {submissions.length === 0 ? (
                          <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-800/60">
                            No submissions received yet.
                          </p>
                        ) : (
                          submissions.map((sub) => {
                            const draft = gradeInputs[sub.uid] ?? {
                              score: sub.score != null ? String(sub.score) : '',
                              feedback: sub.feedback ?? '',
                            };
                            return (
                              <div
                                key={sub.uid}
                                className="space-y-2 rounded-2xl border border-slate-200 p-3 dark:border-slate-800"
                              >
                                <div className="flex items-center justify-between">
                                  <p className="text-xs font-extrabold">{sub.studentName}</p>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      sub.status === 'graded'
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                    }`}
                                  >
                                    {sub.status === 'graded'
                                      ? `Graded ${sub.score}/${activeAssignment.maxPoints}`
                                      : 'Submitted'}
                                  </span>
                                </div>
                                <p className="whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">
                                  {sub.responseText}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  <input
                                    type="number"
                                    min={0}
                                    max={activeAssignment.maxPoints}
                                    value={draft.score}
                                    onChange={(e) =>
                                      setGradeInputs((p) => ({
                                        ...p,
                                        [sub.uid]: { ...draft, score: e.target.value },
                                      }))
                                    }
                                    placeholder={`/${activeAssignment.maxPoints}`}
                                    className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                                  />
                                  <input
                                    type="text"
                                    value={draft.feedback}
                                    onChange={(e) =>
                                      setGradeInputs((p) => ({
                                        ...p,
                                        [sub.uid]: { ...draft, feedback: e.target.value },
                                      }))
                                    }
                                    placeholder="Teacher feedback..."
                                    className="min-w-[140px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleGradeSubmission(sub)}
                                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PEOPLE */}
          {subTab === 'people' && (
            <div className="space-y-4">
              {isStaff && (
                <form
                  onSubmit={handleAddStudentByUid}
                  className="space-y-2.5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h3 className="flex items-center gap-1.5 text-sm font-extrabold">
                    <UserPlus className="h-4 w-4 text-indigo-500" /> Add Student or Teacher by Exact User ID
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    <input
                      type="text"
                      required
                      value={addStudentUid}
                      onChange={(e) => setAddStudentUid(e.target.value)}
                      placeholder="Paste MADSSAPP User ID"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono lg:col-span-2 dark:border-slate-700 dark:bg-slate-800"
                    />
                    <select
                      value={addStudentRole}
                      onChange={(e) => setAddStudentRole(e.target.value as 'student' | 'teacher')}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                    </select>
                    <input
                      type="text"
                      value={addStudentGrade}
                      onChange={(e) => setAddStudentGrade(e.target.value)}
                      placeholder="Grade / Class"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="submit"
                      disabled={addBusy}
                      className="rounded-xl madss-gradient px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                    >
                      {addBusy ? 'Adding...' : 'Add Member'}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {members.map((m) => (
                  <div
                    key={m.uid}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <AvatarBadge name={m.displayName} avatarId={m.avatarId} photoUrl={m.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-extrabold">{m.displayName}</p>
                          <MemberBadgeChips isDeveloper={m.isDeveloper} compact />
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                              m.role === 'owner'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                : m.role === 'teacher'
                                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {m.role}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {m.grade ? `Grade ${m.grade}` : 'Member'}
                          {m.rollNo ? ` · Roll #${m.rollNo}` : ''}
                        </p>
                      </div>
                    </div>
                    {isStaff && m.uid !== activeOrg.ownerId && (
                      <div className="flex items-center gap-1.5">
                        {myRole === 'owner' && (
                          <button
                            type="button"
                            onClick={() => handleToggleRole(m)}
                            className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold hover:bg-indigo-100 dark:bg-slate-800"
                          >
                            Make {m.role === 'teacher' ? 'Student' : 'Teacher'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m)}
                          className="rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ANNOUNCEMENTS */}
          {subTab === 'announcements' && (
            <div className="space-y-4">
              {isStaff && (
                <form
                  onSubmit={handlePostAnnouncement}
                  className="space-y-2.5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h3 className="text-sm font-extrabold">Post School Announcement</h3>
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Notice title (e.g. Science Fair on Friday!)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                  <textarea
                    rows={2}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="Write details for students and parents..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={annPinned}
                        onChange={(e) => setAnnPinned(e.target.checked)}
                      />
                      Pin to top
                    </label>
                    <button
                      type="submit"
                      disabled={annBusy}
                      className="rounded-xl madss-gradient px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                    >
                      {annBusy ? 'Posting...' : 'Post Notice'}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2.5">
                {announcements.length === 0 ? (
                  <p className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900">
                    No announcements yet.
                  </p>
                ) : (
                  announcements.map((n) => (
                    <div
                      key={n.id}
                      className={`rounded-3xl border bg-white p-4 dark:bg-slate-900 ${
                        n.pinned ? 'border-amber-300 dark:border-amber-700/60' : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {n.pinned && <Pin className="h-3.5 w-3.5 text-amber-500" />}
                          <h4 className="text-sm font-extrabold">{n.title}</h4>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-400">by {n.authorName}</span>
                      </div>
                      {n.body && <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">{n.body}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ATTENDANCE */}
          {subTab === 'attendance' && (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold">Daily Attendance Roll Call</h3>
                  <p className="text-xs text-slate-500">
                    {isStaff ? 'Mark each student Present, Late, or Absent.' : 'View recorded school attendance.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={attendanceDate}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  />
                  {isStaff && (
                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Save
                    </button>
                  )}
                </div>
              </div>

              {students.length === 0 ? (
                <p className="text-xs text-slate-500">Add students in the People tab to track attendance.</p>
              ) : (
                <div className="space-y-2">
                  {students.map((st) => {
                    const status: AttendanceStatus = draftAttendance[st.uid] ?? 'present';
                    return (
                      <div
                        key={st.uid}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70"
                      >
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge name={st.displayName} avatarId={st.avatarId} photoUrl={st.photoUrl} size="xs" />
                          <span className="text-xs font-bold">{st.displayName}</span>
                        </div>
                        <div className="flex gap-1">
                          {(['present', 'late', 'absent'] as AttendanceStatus[]).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              disabled={!isStaff}
                              onClick={() => setDraftAttendance((p) => ({ ...p, [st.uid]: opt }))}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                                status === opt
                                  ? opt === 'present'
                                    ? 'bg-emerald-600 text-white'
                                    : opt === 'late'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-rose-600 text-white'
                                  : 'bg-white text-slate-500 dark:bg-slate-900 dark:text-slate-400'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TIMETABLE */}
          {subTab === 'timetable' && (
            <div className="space-y-4">
              {isStaff && (
                <form
                  onSubmit={handleAddTimetableSlot}
                  className="grid gap-2.5 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-3 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <select
                    value={ttDay}
                    onChange={(e) => setTtDay(e.target.value as WeekdayKey)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <input type="time" value={ttStart} onChange={(e) => setTtStart(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
                  <input type="time" value={ttEnd} onChange={(e) => setTtEnd(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
                  <select
                    value={ttSubject}
                    onChange={(e) => setTtSubject(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    {ORG_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <input type="text" value={ttRoom} onChange={(e) => setTtRoom(e.target.value)} placeholder="Room" className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
                  <button
                    type="submit"
                    disabled={ttBusy}
                    className="rounded-xl madss-gradient px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                  >
                    + Period
                  </button>
                </form>
              )}

              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {WEEKDAYS.map((day) => {
                  const slots = timetable
                    .filter((s) => s.day === day)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                  return (
                    <div
                      key={day}
                      className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <h4 className="font-display text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                        {day}
                      </h4>
                      {slots.length === 0 ? (
                        <p className="mt-2 text-[11px] text-slate-400">No classes scheduled.</p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {slots.map((s) => (
                            <li key={s.id} className="rounded-2xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/70">
                              <p className="font-extrabold">{s.subject}</p>
                              <p className="text-[11px] text-slate-500">
                                {s.startTime}–{s.endTime} · {s.room} · {s.teacherName}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
