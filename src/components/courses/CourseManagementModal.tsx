import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Users,
  UserPlus,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Award,
  School
} from 'lucide-react';
import {
  AvailableCourseStudent,
  CourseManagementResponse,
  CourseMonitorRow,
  TeacherHubCourse
} from '@/types/courseStudio';
import { courseStudioService } from '@/services/courseStudioService';

interface CourseManagementModalProps {
  isOpen: boolean;
  course: TeacherHubCourse;
  onClose: () => void;
  onOpenClassroomPublish: () => void;
  onUpdated: () => void;
}

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const CourseManagementModal: React.FC<CourseManagementModalProps> = ({
  isOpen,
  course,
  onClose,
  onOpenClassroomPublish,
  onUpdated
}) => {
  const [activeTab, setActiveTab] = useState<'monitor' | 'assign_students'>('monitor');
  const [data, setData] = useState<CourseManagementResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Monitor filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'not_started' | 'in_progress' | 'completed' | 'expired' | 'missing'>('all');
  const [monitorSearch, setMonitorSearch] = useState('');

  // Extend deadline inline state
  const [extendingRowKey, setExtendingRowKey] = useState<string | null>(null);
  const [extendDueInput, setExtendDueInput] = useState('');
  const [savingAction, setSavingAction] = useState(false);

  // Assign selected students state
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [studentSearch, setStudentSearch] = useState('');
  const [assignOpenDate, setAssignOpenDate] = useState(() => toLocalDatetimeInput(new Date().toISOString()));
  const [assignDueDate, setAssignDueDate] = useState('');

  const loadManagement = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await courseStudioService.getCourseManagement(course.id);
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to load student monitoring data.');
    } finally {
      setLoading(false);
    }
  }, [course.id]);

  useEffect(() => {
    if (isOpen) {
      loadManagement();
    }
  }, [isOpen, loadManagement]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const rows = data?.student_progress_rows || [];

  const counts = useMemo(() => ({
    all: rows.length,
    not_started: rows.filter(r => r.monitor_status === 'not_started').length,
    in_progress: rows.filter(r => r.monitor_status === 'in_progress').length,
    completed: rows.filter(r => r.monitor_status === 'completed').length,
    expired: rows.filter(r => r.monitor_status === 'expired').length,
    missing: rows.filter(r => r.has_missing_required_activities).length
  }), [rows]);

  const filteredRows = useMemo(() => {
    const q = monitorSearch.trim().toLowerCase();
    return rows.filter(r => {
      const matchSearch =
        !q ||
        r.student_name.toLowerCase().includes(q) ||
        r.student_email.toLowerCase().includes(q) ||
        r.classroom_title.toLowerCase().includes(q);
      const matchFilter =
        statusFilter === 'all' ||
        (statusFilter === 'missing' ? r.has_missing_required_activities : r.monitor_status === statusFilter);
      return matchSearch && matchFilter;
    });
  }, [rows, monitorSearch, statusFilter]);

  const availableStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return (data?.available_students || []).filter(s =>
      !q ||
      s.full_name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.classroom_title.toLowerCase().includes(q)
    );
  }, [data?.available_students, studentSearch]);

  const handleExtendSubmit = async (row: CourseMonitorRow) => {
    if (!extendDueInput) {
      setError('Please choose a new deadline date and time.');
      return;
    }
    setSavingAction(true);
    setError(null);
    try {
      await courseStudioService.extendCourseDeadline(course.id, {
        assignment_type: row.assignment_type,
        assignment_id: row.assignment_id,
        due_date: new Date(extendDueInput).toISOString()
      });
      setExtendingRowKey(null);
      showNotice('Deadline extended successfully.');
      await loadManagement();
      onUpdated();
    } catch (err: any) {
      setError(err?.message || 'Failed to extend deadline.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleReassignStudent = async (row: CourseMonitorRow) => {
    const confirmMsg =
      row.monitor_status === 'completed'
        ? `Create a NEW assignment of "${course.title}" for ${row.student_name}? Their previous completion record will remain intact.`
        : `Reassign "${course.title}" to ${row.student_name} with fresh access?`;
    if (!window.confirm(confirmMsg)) return;

    setSavingAction(true);
    setError(null);
    try {
      const oneWeekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      await courseStudioService.assignCourseToStudents(course.id, {
        student_ids: [row.student_id],
        classroom_id: row.classroom_id,
        available_from: new Date().toISOString(),
        due_date: oneWeekLater,
        reassign: true,
        reassigned_from_id: row.assignment_type === 'student' ? row.assignment_id : null
      });
      showNotice(`New assignment created for ${row.student_name}. Previous history preserved.`);
      await loadManagement();
      onUpdated();
    } catch (err: any) {
      setError(err?.message || 'Failed to reassign course.');
    } finally {
      setSavingAction(false);
    }
  };

  const handleAssignSelectedStudents = async () => {
    if (selectedStudentIds.size === 0) {
      setError('Select at least one student.');
      return;
    }
    setSavingAction(true);
    setError(null);
    try {
      await courseStudioService.assignCourseToStudents(course.id, {
        student_ids: Array.from(selectedStudentIds),
        available_from: assignOpenDate ? new Date(assignOpenDate).toISOString() : new Date().toISOString(),
        due_date: assignDueDate ? new Date(assignDueDate).toISOString() : null
      });
      setSelectedStudentIds(new Set());
      showNotice(`Assigned course to ${selectedStudentIds.size} student(s).`);
      setActiveTab('monitor');
      await loadManagement();
      onUpdated();
    } catch (err: any) {
      setError(err?.message || 'Failed to assign course.');
    } finally {
      setSavingAction(false);
    }
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds(prev => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#0a213c] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-200 text-[11px] font-black uppercase tracking-wider border border-sky-400/30">
              <Users className="w-3.5 h-3.5" />
              <span>Assignment &amp; Progress Controls</span>
            </span>
            <h2 className="text-lg sm:text-xl font-black tracking-tight">{course.title}</h2>
            <p className="text-xs text-slate-300">
              Monitor student progress, extend deadlines, or assign to classrooms and individual students.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-6 pt-3 pb-2 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('monitor')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'monitor'
                  ? 'bg-[#026fc3] text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              Student Monitor &amp; Deadlines ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('assign_students')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'assign_students'
                  ? 'bg-[#026fc3] text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Assign Selected Students</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenClassroomPublish();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-50 text-[#026fc3] border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
          >
            <School className="w-3.5 h-3.5" />
            <span>Assign Entire Classrooms</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs font-bold text-slate-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#026fc3]" />
              Loading student assignments...
            </div>
          ) : activeTab === 'monitor' ? (
            <div className="space-y-4">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'not_started', label: `Not Started (${counts.not_started})` },
                  { id: 'in_progress', label: `Learning (${counts.in_progress})` },
                  { id: 'completed', label: `Completed (${counts.completed})` },
                  { id: 'expired', label: `Expired (${counts.expired})` },
                  { id: 'missing', label: `Missing Activities (${counts.missing})` }
                ] as const).map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                      statusFilter === f.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={monitorSearch}
                  onChange={e => setMonitorSearch(e.target.value)}
                  placeholder="Search student name, email, or classroom..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                />
              </div>

              {filteredRows.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-medium">
                  No student records match this filter. Use &ldquo;Assign Selected Students&rdquo; or &ldquo;Assign Entire Classrooms&rdquo; to assign this course.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredRows.map(row => (
                    <div
                      key={row.row_key}
                      className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 transition-all space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-sm text-slate-900">{row.student_name}</span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                              {row.classroom_title}
                            </span>
                            {row.monitor_status === 'completed' && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black inline-flex items-center gap-1">
                                <Award className="w-3 h-3" /> Completed
                              </span>
                            )}
                            {row.monitor_status === 'in_progress' && (
                              <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#026fc3] border border-sky-200 text-[10px] font-black">
                                Learning ({Math.round(row.progress_percent)}%)
                              </span>
                            )}
                            {row.monitor_status === 'not_started' && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                Not Started
                              </span>
                            )}
                            {row.monitor_status === 'expired' && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black">
                                Expired
                              </span>
                            )}
                            {row.monitor_status === 'upcoming' && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black">
                                Upcoming
                              </span>
                            )}
                            {row.has_missing_required_activities && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">
                                Pending Activities
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium">
                            <span>Opens: {row.available_from ? new Date(row.available_from).toLocaleString() : 'Immediately'}</span>
                            <span>Deadline: {row.due_date ? new Date(row.due_date).toLocaleString() : 'No deadline'}</span>
                            {row.completed_at && (
                              <span className="text-emerald-700 font-bold">
                                Completed: {new Date(row.completed_at).toLocaleDateString()}
                                {row.final_score !== null && row.final_max_score ? ` • Score: ${row.final_score}/${row.final_max_score}` : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {row.monitor_status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => {
                                setExtendingRowKey(extendingRowKey === row.row_key ? null : row.row_key);
                                setExtendDueInput(toLocalDatetimeInput(row.due_date || new Date(Date.now() + 7 * 86400000).toISOString()));
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5 text-[#026fc3]" />
                              <span>Extend Deadline</span>
                            </button>
                          )}

                          {(row.monitor_status === 'expired' || row.monitor_status === 'completed') && (
                            <button
                              type="button"
                              disabled={savingAction}
                              onClick={() => handleReassignStudent(row)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-[#026fc3] hover:bg-sky-100 cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{row.monitor_status === 'completed' ? 'Assign Again (New)' : 'Reassign'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {extendingRowKey === row.row_key && (
                        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <label className="text-xs font-bold text-slate-600">
                            New Deadline ({row.assignment_type === 'classroom' ? 'Classroom-wide' : 'Student'}):
                          </label>
                          <input
                            type="datetime-local"
                            value={extendDueInput}
                            onChange={e => setExtendDueInput(e.target.value)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
                          />
                          <button
                            type="button"
                            disabled={savingAction}
                            onClick={() => handleExtendSubmit(row)}
                            className="px-3.5 py-1.5 rounded-xl bg-[#026fc3] text-white text-xs font-black hover:bg-[#025ca5] cursor-pointer disabled:opacity-50"
                          >
                            Save Deadline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#026fc3]" />
                    <span>Opening Date &amp; Time</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={assignOpenDate}
                    onChange={e => setAssignOpenDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-rose-500" />
                    <span>Deadline (Optional)</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={assignDueDate}
                    onChange={e => setAssignDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                  />
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)}
                  placeholder="Search students across your classrooms..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                />
              </div>

              {availableStudents.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  No students found in your classrooms yet.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {availableStudents.map((st: AvailableCourseStudent) => {
                    const checked = selectedStudentIds.has(st.id);
                    return (
                      <label
                        key={st.id}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                          checked ? 'bg-sky-50 border-sky-300' : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudentSelection(st.id)}
                            className="w-4 h-4 accent-[#026fc3] rounded"
                          />
                          <div>
                            <p className="text-xs font-black text-slate-900">{st.full_name}</p>
                            <p className="text-[11px] text-slate-500">{st.email}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          {st.classroom_title}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">
                  {selectedStudentIds.size} student(s) selected
                </span>
                <button
                  type="button"
                  disabled={savingAction || selectedStudentIds.size === 0}
                  onClick={handleAssignSelectedStudents}
                  className="px-5 py-2.5 rounded-xl bg-[#026fc3] hover:bg-[#025ca5] text-white text-xs font-black shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {savingAction ? 'Assigning...' : 'Assign Course to Selected Students'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
