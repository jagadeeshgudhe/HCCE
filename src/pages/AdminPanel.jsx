import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import {
  Users,
  Search,
  Shield,
  ShieldOff,
  Loader2,
  Activity,
  User,
  Globe,
  Clock,
} from 'lucide-react';
import adminService from '../services/adminService';
import Badge from '../components/Badge';
import { Table, THead, TBody, TR, TH, TD } from '../components/Table';

export default function AdminPanel() {
  const [tab, setTab] = useState('users');

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  // Logs state
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logSearch, setLogSearch] = useState('');

  useEffect(() => {
    loadUsers();
    loadLogs();
  }, []);

  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const data = await adminService.getUsers();
      setUsers(data || []);
    } catch {
      setUsers([]);
    } finally { setUsersLoading(false); }
  };

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const data = await adminService.getGlobalActivity();
      setLogs(data || []);
    } catch {
      setLogs([]);
    } finally { setLogsLoading(false); }
  };

  const toggleUserStatus = async (user) => {
    setTogglingId(user.id);
    try {
      await adminService.toggleUserStatus(user.id, !user.active);
      toast.success(`${user.username} ${user.active ? 'suspended' : 'activated'}`);
      await loadUsers();
      await loadLogs();
    } catch {
      toast.error('Failed to update user status');
    } finally {
      setTogglingId(null);
    }
  };

  const filteredLogs = logs.filter(
    (l) =>
      l.action.toLowerCase().includes(logSearch.toLowerCase()) ||
      l.user.toLowerCase().includes(logSearch.toLowerCase()) ||
      (l.details && l.details.toLowerCase().includes(logSearch.toLowerCase()))
  );

  const tabs = [
    { key: 'users', label: 'User Management', icon: Users },
    { key: 'logs', label: 'Global Activity', icon: Activity },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Admin Panel</h1>
        <p className="text-sm text-slate-500 mt-1">
          Governance controls and security monitoring
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg border border-gray-200 bg-white shadow-sm w-fit">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                tab === t.key
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-200/40'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* User Management Tab */}
      {tab === 'users' && (
        <motion.div
          key="users"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden"
        >
          {usersLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
            </div>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>User</TH>
                  <TH>Email</TH>
                  <TH>Role</TH>
                  <TH>Status</TH>
                  <TH>Joined</TH>
                  <TH>Action</TH>
                </TR>
              </THead>
              <TBody>
                {users.map((u) => (
                  <TR key={u.id}>
                    <TD>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center">
                          <User className="w-3.5 h-3.5 text-blue-600" />
                        </div>
                        <span className="text-sm text-slate-900">{u.username}</span>
                      </div>
                    </TD>
                    <TD>
                      <span className="text-xs text-slate-500">{u.email}</span>
                    </TD>
                    <TD>
                      <Badge variant={u.role === 'Admin/Auditor' ? 'blue' : u.role === 'Auditor' ? 'cyan' : 'default'}>
                        {u.role}
                      </Badge>
                    </TD>
                    <TD>
                      <Badge variant={u.active ? 'success' : 'danger'}>
                        {u.active ? 'Active' : 'Suspended'}
                      </Badge>
                    </TD>
                    <TD>
                      <span className="text-xs text-slate-500 font-mono">{u.joinedAt}</span>
                    </TD>
                    <TD>
                      <button
                        onClick={() => toggleUserStatus(u)}
                        disabled={togglingId === u.id}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all disabled:opacity-50 ${
                          u.active
                            ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        {togglingId === u.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : u.active ? (
                          <ShieldOff className="w-3 h-3" />
                        ) : (
                          <Shield className="w-3 h-3" />
                        )}
                        {u.active ? 'Suspend' : 'Activate'}
                      </button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </motion.div>
      )}

      {/* Global Activity Logs Tab */}
      {tab === 'logs' && (
        <motion.div
          key="logs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search activity logs..."
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 bg-white border border-gray-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          <div className="rounded-xl p-6 border border-gray-200 bg-white shadow-sm">
            {logsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-slate-500">
                <Activity className="w-8 h-8 mb-2" />
                <p className="text-sm">No activity logs found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredLogs.map((log, idx) => (
                  <motion.div
                    key={log.id || idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03, duration: 0.3 }}
                    className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 border border-gray-200 hover:border-gray-300 transition-colors"
                  >
                    <div className="mt-0.5 p-1.5 rounded-md bg-blue-50 border border-blue-100">
                      <Activity className="w-3.5 h-3.5 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="default">{log.action}</Badge>
                      </div>
                      <p className="text-sm text-slate-900 truncate">{log.details}</p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <User className="w-3 h-3" />
                          {log.user}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <Globe className="w-3 h-3" />
                          {log.ip}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-500 font-mono">
                          <Clock className="w-3 h-3" />
                          {log.timestamp}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
