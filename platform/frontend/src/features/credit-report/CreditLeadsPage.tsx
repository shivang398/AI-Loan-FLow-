import React, { useCallback, useEffect, useState } from 'react';
import { Table, Button, Input, Select, Tabs, App, Tooltip } from 'antd';
import { Download, RefreshCw, Phone } from 'lucide-react';
import { useSelector } from 'react-redux';
import type { ColumnsType } from 'antd/es/table';
import type { RootState } from '../../store';
import api from '../../shared/services/apiClient';

const NAVY = '#0B1E3D';
const GOLD = '#C4993A';
const MUTED = '#7A92B5';
const BORDER = '#D4DCE8';

type Band = 'ALL' | 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'NO_HISTORY' | 'NOT_FETCHED';

const BANDS: { key: Band; label: string; color: string }[] = [
  { key: 'ALL',         label: 'All',             color: NAVY },
  { key: 'EXCELLENT',   label: 'Excellent 750+',  color: '#1a7f4b' },
  { key: 'GOOD',        label: 'Good 700–749',    color: '#1656b8' },
  { key: 'FAIR',        label: 'Fair 650–699',    color: '#8f6300' },
  { key: 'POOR',        label: 'Poor below 650',  color: '#c0392b' },
  { key: 'NO_HISTORY',  label: 'No credit history', color: '#6B7280' },
  { key: 'NOT_FETCHED', label: 'Report not fetched', color: '#9CA3AF' },
];

interface LeadInfo {
  id: string;
  assignedTo: string | null;
  status: string;
  lastDisposition: string | null;
  lastCalledAt: string | null;
  nextCallbackAt: string | null;
  totalAttempts: number;
}

interface Row {
  id: string;
  name: string;
  mobile: string | null;
  mobileLast4: string;
  status: 'SUCCESS' | 'NOT_FOUND' | 'UNAVAILABLE';
  score: number | null;
  bureau: string | null;
  createdAt: string;
  lead: LeadInfo | null;
}

const scoreColour = (s: number) => (s >= 750 ? '#1a7f4b' : s >= 700 ? '#1656b8' : s >= 650 ? '#8f6300' : '#c0392b');
const fmtDate = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const pretty = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());

/**
 * Credit-check leads: everyone who checked their credit score on the website, handed out in turn to the
 * Ops team. Ops see the ones assigned to them; Admin sees all and who each one is assigned to.
 */
const CreditLeadsPage: React.FC = () => {
  const { message } = App.useApp();
  const isAdmin = useSelector((s: RootState) => s.auth.user?.role) === 'ADMIN';
  const [band, setBand] = useState<Band>('ALL');
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Partial<Record<Band, number>>>({});
  const [team, setTeam] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState('');
  const [assignedTo, setAssignedTo] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/credit-reports/leads', { params: { band, page, size: 20, q: q || undefined, assignedTo } });
      setRows(data.data.items);
      setCounts(data.data.counts);
      setTeam(data.data.team ?? []);
    } catch {
      message.error('Could not load credit-check leads');
    } finally {
      setLoading(false);
    }
  }, [band, page, q, assignedTo, message]);

  useEffect(() => { load(); }, [load]);

  const download = async (row: Row) => {
    setDownloading(row.id);
    try {
      const res = await api.get(`/credit-reports/${row.id}/pdf`, { responseType: 'blob' });
      const name = /filename="([^"]+)"/.exec(res.headers['content-disposition'] ?? '')?.[1] ?? `credit-report-${row.id}.pdf`;
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      message.error('Could not download the report');
    } finally {
      setDownloading(null);
    }
  };

  const columns: ColumnsType<Row> = [
    {
      title: 'Customer', dataIndex: 'name',
      render: (name: string, r) => (
        <div>
          <div style={{ fontWeight: 600, color: NAVY }}>{name}</div>
          {r.mobile
            ? <a href={`tel:+91${r.mobile}`} style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Phone size={11} />{r.mobile}</a>
            : <span style={{ fontSize: 12, color: MUTED }}>XXXXXX{r.mobileLast4}</span>}
        </div>
      ),
    },
    {
      title: 'Score', dataIndex: 'score', width: 120,
      render: (s: number | null, r) => r.status === 'SUCCESS' && s !== null && s > 0
        ? <span style={{ fontWeight: 700, fontSize: 15, color: scoreColour(s) }}>{s}</span>
        : <span style={{ color: MUTED, fontSize: 12 }}>{r.status === 'UNAVAILABLE' ? 'Not fetched' : 'No history'}</span>,
    },
    { title: 'Checked on', dataIndex: 'createdAt', width: 170, render: (d: string) => <span style={{ fontSize: 12 }}>{fmtDate(d)}</span> },
    ...(isAdmin ? [{
      title: 'Assigned to', key: 'assignedTo', width: 200,
      render: (_: unknown, r: Row) => r.lead?.assignedTo
        ? <span style={{ fontSize: 12, fontWeight: 600, color: NAVY }}>{r.lead.assignedTo}</span>
        : <span style={{ fontSize: 12, color: '#DC2626' }}>Unassigned</span>,
    }] : []),
    {
      title: 'Call status', key: 'lead', width: 190,
      render: (_: unknown, r) => {
        if (!r.lead) return <span style={{ color: MUTED }}>—</span>;
        return (
          <div style={{ fontSize: 12 }}>
            <div style={{ fontWeight: 600 }}>{r.lead.lastDisposition ? pretty(r.lead.lastDisposition) : pretty(r.lead.status)}</div>
            <div style={{ color: MUTED }}>
              {r.lead.totalAttempts} call{r.lead.totalAttempts === 1 ? '' : 's'}
              {r.lead.nextCallbackAt ? ` · callback ${fmtDate(r.lead.nextCallbackAt)}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      title: '', key: 'pdf', width: 130, align: 'right',
      render: (_: unknown, r) => r.status === 'SUCCESS'
        ? <Button size="small" icon={<Download size={13} />} loading={downloading === r.id} onClick={() => download(r)}>Report</Button>
        : null,
    },
  ];

  return (
    <div>
      <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontWeight: 700, fontSize: 22, color: NAVY, letterSpacing: '-0.02em' }}>
        Credit Leads
      </div>
      <div style={{ fontSize: 13, color: MUTED, marginBottom: 16 }}>
        {isAdmin
          ? 'Everyone who checked their credit score on the website. Each one is given in turn to the next Operations team member.'
          : 'Customers who checked their credit score on the website and were assigned to you. Log calls from the Call Queue.'}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Input.Search allowClear placeholder="Search name or mobile" style={{ width: 220 }} onSearch={v => { setPage(0); setQ(v.trim()); }} />
          {isAdmin && (
            <Select allowClear placeholder="All team members" style={{ width: 240 }} value={assignedTo}
              onChange={v => { setPage(0); setAssignedTo(v); }}
              options={team.map(e => ({ value: e, label: e }))} />
          )}
        </div>
        <Button size="small" icon={<RefreshCw size={13} />} onClick={load}>Refresh</Button>
      </div>

      <Tabs
        activeKey={band}
        onChange={k => { setPage(0); setBand(k as Band); }}
        items={BANDS.map(b => ({
          key: b.key,
          label: (
            <Tooltip title={b.key === 'NOT_FETCHED' ? 'The bureau could not be reached when they checked' : undefined}>
              <span style={{ color: band === b.key ? b.color : undefined, fontWeight: 600 }}>
                {b.label} <span style={{ color: MUTED, fontWeight: 500 }}>({counts[b.key] ?? 0})</span>
              </span>
            </Tooltip>
          ),
        }))}
      />

      <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderTop: `3px solid ${GOLD}` }}>
        <Table<Row>
          columns={columns}
          dataSource={rows}
          rowKey="id"
          loading={loading}
          size="middle"
          scroll={{ x: 760 }}
          pagination={{ current: page + 1, pageSize: 20, total: counts[band] ?? 0, showSizeChanger: false, onChange: p => setPage(p - 1) }}
          locale={{ emptyText: <div style={{ padding: 40, color: MUTED, textAlign: 'center' }}>No credit-check leads here yet</div> }}
        />
      </div>
    </div>
  );
};

export default CreditLeadsPage;
