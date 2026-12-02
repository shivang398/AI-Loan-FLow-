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
  openBySource: Record<string, number>;
}

interface TeamLead {
  id: string;
  firstName: string;
  lastName: string;
  mobile: string;
  source: string;
  status: string;
  loanType: string | null;
  loanAmount: string | number | null;
  currentCity: string | null;
  currentDistrict: string | null;
  currentState: string | null;
  currentPincode: string | null;
  lastDisposition: string | null;
  nextCallbackAt: string | null;
  totalAttempts: number;
  createdAt: string;
  creditCheck: { score: number | null; status: string } | null;
}

/** Where a lead came from (leads.source) */
const SOURCES: Record<string, { label: string; color: string; bg: string }> = {
  WEBSITE:      { label: 'Website — Apply form', color: '#0B1E3D', bg: '#eef2f8' },
  CREDIT_CHECK: { label: 'Website — Credit check', color: '#1656b8', bg: '#eff5ff' },
  WHATSAPP:     { label: 'WhatsApp', color: '#15803D', bg: '#f0faf4' },
};
const sourceOf = (k: string) => SOURCES[k] ?? { label: pretty(k || 'OTHER'), color: '#475569', bg: '#f1f5f9' };

const SourceChips: React.FC<{ counts: Record<string, number> }> = ({ counts }) => {
  const entries = Object.entries(counts).filter(([, n]) => n > 0);
  if (entries.length === 0) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {entries.map(([k, n]) => {
        const s = sourceOf(k);
        return <span key={k} style={{ fontSize: 11, fontWeight: 700, color: s.color, background: s.bg, padding: '2px 8px', whiteSpace: 'nowrap' }}>{s.label} · {n}</span>;
      })}
    </div>
  );
};

const scoreColour = (s: number) => (s >= 750 ? '#1a7f4b' : s >= 700 ? '#1656b8' : s >= 650 ? '#8f6300' : '#c0392b');
const place = (l: TeamLead) => [l.currentCity || l.currentDistrict, l.currentState].filter(Boolean).join(', ') + (l.currentPincode ? ` ${l.currentPincode}` : '');

/** One person's leads, loaded when their row is opened */
const MemberLeads: React.FC<{ connectorId: string }> = ({ connectorId }) => {
  const [leads, setLeads] = useState<TeamLead[] | null>(null);
  useEffect(() => {
    apiClient.get(`/team/ops/${connectorId}/leads`).then(r => setLeads(r.data.data)).catch(() => setLeads([]));
  }, [connectorId]);

  const cols: ColumnsType<TeamLead> = [
    { title: 'Customer', key: 'name', width: 190, render: (_, l) => (
      <div>
        <div style={{ fontWeight: 600 }}>{`${l.firstName} ${l.lastName}`.trim()}</div>
        <a href={`tel:+91${l.mobile}`} style={{ fontSize: 12 }}>{l.mobile}</a>
      </div>
    ) },
    { title: 'Came from', dataIndex: 'source', width: 190, render: (src: string) => {
      const s = sourceOf(src);
      return <span style={{ fontSize: 11, fontWeight: 700, color: s.color, background: s.bg, padding: '2px 8px' }}>{s.label}</span>;
    } },
    { title: 'Location', key: 'place', width: 190, render: (_, l) => place(l) || <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Not given</span> },
    { title: 'Loan / score', key: 'need', width: 160, render: (_, l) => {
      if (l.creditCheck) {
        const sc = l.creditCheck.score;
        return l.creditCheck.status === 'SUCCESS' && sc && sc > 0
          ? <span>CIBIL <b style={{ color: scoreColour(sc) }}>{sc}</b></span>
          : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{l.creditCheck.status === 'UNAVAILABLE' ? 'Score not fetched' : 'No credit history'}</span>;
      }
      return l.loanAmount ? <span style={{ fontSize: 12 }}>{l.loanType ? `${pretty(l.loanType)} · ` : ''}₹{Number(l.loanAmount).toLocaleString('en-IN')}</span> : '—';
    } },
    { title: 'Status', key: 'status', width: 170, render: (_, l) => (
      <div style={{ fontSize: 12 }}>
        <div style={{ fontWeight: 600 }}>{pretty(l.lastDisposition || l.status)}</div>
        <div style={{ color: 'var(--text-muted)' }}>{l.totalAttempts} call{l.totalAttempts === 1 ? '' : 's'}{l.nextCallbackAt ? ` · callback ${new Date(l.nextCallbackAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</div>
      </div>
    ) },
    { title: 'Received', dataIndex: 'createdAt', width: 110, render: (d: string) => <span style={{ fontSize: 12 }}>{new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span> },
  ];

  return (
    <Table<TeamLead>
      size="small"
      columns={cols}
      dataSource={leads ?? []}
      loading={leads === null}
      rowKey="id"
      pagination={{ pageSize: 10, hideOnSinglePage: true }}
      scroll={{ x: 1000 }}
      locale={{ emptyText: 'No leads assigned yet' }}
    />
  );
};

interface Totals {
  openBySource: Record<string, number>;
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
    { title: 'Open leads came from', key: 'sources', width: 260, render: (_, m) => <SourceChips counts={m.openBySource ?? {}} /> },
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

      {totals && Object.keys(totals.openBySource ?? {}).length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12, fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
          Open leads came from: <SourceChips counts={totals.openBySource} />
        </div>
      )}
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Click a person to see their leads: where each came from, location, score and call status.</div>
      <div style={{ background: '#fff', border: '1px solid var(--surface-3)' }}>
        <Table<Member>
          columns={columns}
          dataSource={members}
          rowKey="connectorId"
          loading={loading}
          pagination={false}
          scroll={{ x: 1310 }}
          expandable={{
            expandedRowRender: m => <MemberLeads connectorId={m.connectorId} />,
            expandRowByClick: true,
          }}
          locale={{ emptyText: <Empty description="No one is in your team yet — the admin adds Operations staff to your team in User Management" style={{ padding: '50px 0' }} /> }}
        />
      </div>
    </div>
  );
};

export default MyTeam;
