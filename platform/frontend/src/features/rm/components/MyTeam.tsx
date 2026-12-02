import React, { useCallback, useEffect, useState } from 'react';
import { Table, Button, Tag, Empty, App, Tooltip } from 'antd';
import { RefreshCw, Users, PhoneCall, AlarmClock, ThumbsUp, Inbox, Trophy } from 'lucide-react';
import type { ColumnsType } from 'antd/es/table';
import apiClient from '../../../shared/services/apiClient';

interface Member {
  connectorId: string;
  name: string;
  email: string;
  status: string;
  leads: { total: number; open: number; fresh: number; won: number; lost: number };
  callbacksDueToday: number;
  callbacksOverdue: number;
  callsToday: number;
  interestedToday: number;
  dispositionsToday: Record<string, number>;
  lastCallAt: string | null;
}

interface Totals {
  people: number; openLeads: number; freshLeads: number; callsToday: number;
  interestedToday: number; callbacksOverdue: number; won: number;
}

const pretty = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

/** RM: the Operations staff in their team — workload, today's calls and follow-ups, per person. */
const MyTeam: React.FC = () => {
  const { message } = App.useApp();
  const [members, setMembers] = useState<Member[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get('/team/ops');
      setMembers(data.data.members);
      setTotals(data.data.totals);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Could not load your team');
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => { load(); }, [load]);

  const kpis = totals ? [
    { label: 'Team members',      value: totals.people,           icon: Users,      color: '#8b5cf6', bg: '#f5f3ff' },
    { label: 'Open leads',        value: totals.openLeads,        icon: Inbox,      color: '#0B1E3D', bg: '#eef2f8' },
    { label: 'Not yet called',    value: totals.freshLeads,       icon: Inbox,      color: '#1656b8', bg: '#eff5ff' },
    { label: 'Calls today',       value: totals.callsToday,       icon: PhoneCall,  color: '#15803D', bg: '#f0faf4' },
    { label: 'Interested today',  value: totals.interestedToday,  icon: ThumbsUp,   color: '#C4993A', bg: '#fdf8ee' },
    { label: 'Overdue callbacks', value: totals.callbacksOverdue, icon: AlarmClock, color: '#DC2626', bg: '#fef2f2' },
    { label: 'Converted',         value: totals.won,              icon: Trophy,     color: '#15803D', bg: '#f0faf4' },
  ] : [];

  const columns: ColumnsType<Member> = [
    {
      title: 'Team member', dataIndex: 'name', fixed: 'left', width: 220,
      render: (name: string, m) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{name}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.email}</div>
          {m.status !== 'ACTIVE' && <Tag color="default" style={{ marginTop: 4 }}>{m.status}</Tag>}
        </div>
      ),
    },
    { title: 'Open leads', key: 'open', width: 100, align: 'center', sorter: (a, b) => a.leads.open - b.leads.open, render: (_, m) => <b>{m.leads.open}</b> },
    { title: 'Not called', key: 'fresh', width: 100, align: 'center', sorter: (a, b) => a.leads.fresh - b.leads.fresh,
      render: (_, m) => <span style={{ color: m.leads.fresh > 0 ? '#1656b8' : undefined, fontWeight: 600 }}>{m.leads.fresh}</span> },
    {
      title: 'Calls today', key: 'calls', width: 150, sorter: (a, b) => a.callsToday - b.callsToday,
      render: (_, m) => (
        <Tooltip title={Object.keys(m.dispositionsToday).length
          ? Object.entries(m.dispositionsToday).map(([k, v]) => `${pretty(k)}: ${v}`).join(' · ')
          : 'No calls logged today'}>
          <div>
            <b style={{ color: m.callsToday === 0 ? '#DC2626' : '#15803D' }}>{m.callsToday}</b>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.lastCallAt ? ` · last ${time(m.lastCallAt)}` : ''}</span>
          </div>
        </Tooltip>
      ),
    },
    { title: 'Interested today', dataIndex: 'interestedToday', width: 120, align: 'center', sorter: (a, b) => a.interestedToday - b.interestedToday },
    {
      title: 'Callbacks', key: 'cb', width: 150,
      render: (_, m) => (
        <div style={{ fontSize: 12 }}>
          <div>{m.callbacksDueToday} due by tonight</div>
          {m.callbacksOverdue > 0 && <div style={{ color: '#DC2626', fontWeight: 700 }}>{m.callbacksOverdue} overdue</div>}
        </div>
      ),
    },
    { title: 'Converted', key: 'won', width: 100, align: 'center', sorter: (a, b) => a.leads.won - b.leads.won, render: (_, m) => <span style={{ color: '#15803D', fontWeight: 700 }}>{m.leads.won}</span> },
    { title: 'Not interested', key: 'lost', width: 120, align: 'center', render: (_, m) => m.leads.lost },
    { title: 'All leads', key: 'total', width: 90, align: 'center', render: (_, m) => m.leads.total },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>My Team</h1>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
            Your Operations team: the leads each person holds, today's calls and follow-ups. Numbers for today reset at midnight.
          </div>
        </div>
        <Button icon={<RefreshCw size={14} />} onClick={load} loading={loading}>Refresh</Button>
      </div>

      {kpis.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
          {kpis.map(k => (
            <div key={k.label} style={{ background: '#fff', border: '1px solid var(--surface-3)', padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ width: 36, height: 36, background: k.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <k.icon size={17} color={k.color} />
              </div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 900, color: k.color, lineHeight: 1 }}>{k.value}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginTop: 3 }}>{k.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ background: '#fff', border: '1px solid var(--surface-3)' }}>
        <Table<Member>
          columns={columns}
          dataSource={members}
          rowKey="connectorId"
          loading={loading}
          pagination={false}
          scroll={{ x: 1050 }}
          locale={{ emptyText: <Empty description="No one is in your team yet — the admin adds Operations staff to your team in User Management" style={{ padding: '50px 0' }} /> }}
        />
      </div>
    </div>
  );
};

export default MyTeam;
