'use client';

import { useState, useEffect } from 'react';
import { getDashboardData } from '@/app/actions';
import {
  TrendingUp,
  Briefcase,
  Users,
  MessageSquare,
  DollarSign,
  ArrowRight,
  Plus
} from 'lucide-react';
import Link from 'next/link';

const LEAD_BADGE_MAP: Record<string, string> = {
  won: 'admin-badge-green',
  proposal: 'admin-badge-amber',
  contacted: 'admin-badge-sky',
  lost: 'admin-badge-red',
  new: 'admin-badge-blue',
};

export default function AdminOverview() {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      const data = await getDashboardData();
      setDashboardData(data);
      setLoading(false);
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-28 text-[var(--admin-text-muted)] text-sm gap-3">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-[var(--admin-border)] border-t-[var(--admin-accent)]" />
        <span>Loading overview...</span>
      </div>
    );
  }

  const { stats, leads, consultations, projects, invoices } = dashboardData || {
    stats: {
      totalLeads: 0,
      newLeads: 0,
      contactedLeads: 0,
      proposalLeads: 0,
      wonLeads: 0,
      lostLeads: 0,
      winRate: 0,
      wonRevenue: 0,
      pipelineRevenue: 0
    },
    leads: [],
    submissions: [],
    consultations: [],
    projects: [],
    invoices: []
  };

  const totalInvoiced = invoices.reduce((sum: number, inv: any) => sum + Number(inv.total_amount || 0), 0);
  const paidInvoiced = invoices
    .filter((inv: any) => inv.status === 'Paid')
    .reduce((sum: number, inv: any) => sum + Number(inv.total_amount || 0), 0);
  const pendingInvoiced = invoices
    .filter((inv: any) => inv.status === 'Pending' || inv.status === 'Partial')
    .reduce((sum: number, inv: any) => sum + Number(inv.total_amount || 0), 0);
  const collectionRate = totalInvoiced > 0 ? Math.round((paidInvoiced / totalInvoiced) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--admin-text)] tracking-tight">Overview</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-0.5">
            Welcome back. Here is your agency summary.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/portfolio?add=true"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-muted)] text-[var(--admin-text)] font-medium text-sm transition-colors"
          >
            Add Project
          </Link>
          <Link
            href="/admin/clients"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-medium text-sm transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Client
          </Link>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[var(--admin-text-muted)]">Won Revenue</p>
          <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
            ₹{Number(stats.wonRevenue || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[var(--admin-accent-text)] mt-1.5 font-medium flex items-center gap-1">
            <TrendingUp className="h-3.5 w-3.5" /> {stats.wonLeads || 0} closed won
          </p>
        </div>

        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[var(--admin-text-muted)]">Active Pipeline</p>
          <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
            ₹{Number(stats.pipelineRevenue || 0).toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1.5">
            {stats.proposalLeads || 0} active proposals
          </p>
        </div>

        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[var(--admin-text-muted)]">Win Rate</p>
          <p className="text-2xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
            {stats.winRate || 0}%
          </p>
          <div className="w-full h-2 bg-[var(--admin-surface-muted)] rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-[var(--admin-accent)] rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, stats.winRate || 0))}%` }}
            />
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium text-[var(--admin-text-muted)]">Paid / Total</p>
          <p className="text-xl font-bold text-[var(--admin-text)] mt-2 tabular-nums">
            ₹{paidInvoiced.toLocaleString('en-IN')}{' '}
            <span className="text-sm font-normal text-[var(--admin-text-muted)]">
              / ₹{totalInvoiced.toLocaleString('en-IN')}
            </span>
          </p>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1.5">
            {collectionRate}% collected · ₹{pendingInvoiced.toLocaleString('en-IN')} pending
          </p>
        </div>
      </div>

      {/* Quick Counts Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Leads', count: stats.totalLeads || 0, icon: Users, href: '/admin/leads' },
          { label: 'Consultations', count: consultations.length, icon: MessageSquare, href: '/admin/leads' },
          { label: 'Active Projects', count: projects.length, icon: Briefcase, href: '/admin/projects' },
          { label: 'Invoices', count: invoices.length, icon: DollarSign, href: '/admin/invoices' },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[var(--admin-border-strong)] rounded-xl px-4 py-3.5 flex items-center gap-3.5 transition-colors"
          >
            <div className="w-9 h-9 rounded-lg bg-[var(--admin-surface-muted)] flex items-center justify-center shrink-0">
              <item.icon className="h-4 w-4 text-[var(--admin-text-secondary)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--admin-text-muted)]">{item.label}</p>
              <p className="text-lg font-bold text-[var(--admin-text)] leading-tight tabular-nums">
                {item.count}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Two-Column Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Leads */}
        <section className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 flex items-center justify-between border-b border-[var(--admin-border)]">
            <div>
              <h2 className="text-base font-semibold text-[var(--admin-text)]">Recent Leads</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Latest prospective client inquiries
              </p>
            </div>
            <Link
              href="/admin/leads"
              className="text-xs font-medium text-[var(--admin-accent-text)] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {leads.slice(0, 5).length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)] text-center py-10">
                No recent leads found.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--admin-surface-muted)] text-xs font-medium text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="px-5 py-2.5">Client</th>
                    <th className="px-4 py-2.5">Project</th>
                    <th className="px-4 py-2.5">Budget</th>
                    <th className="px-5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {leads.slice(0, 5).map((lead: any) => {
                    const statusKey = (lead.status || 'new').toLowerCase();
                    const badgeClass = LEAD_BADGE_MAP[statusKey] || LEAD_BADGE_MAP.new;
                    return (
                      <tr key={lead.id} className="hover:bg-[var(--admin-surface-hover)] transition-colors">
                        <td className="px-5 py-3 font-medium text-[var(--admin-text)] whitespace-nowrap">
                          {lead.leadName}
                        </td>
                        <td className="px-4 py-3 text-[var(--admin-text-secondary)] truncate max-w-[160px]">
                          {lead.projectType || lead.businessName || '—'}
                        </td>
                        <td className="px-4 py-3 text-[var(--admin-text-secondary)] whitespace-nowrap tabular-nums">
                          {lead.budgetRange || '—'}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border capitalize ${badgeClass}`}
                          >
                            {lead.status || 'new'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Recent Invoices */}
        <section className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 flex items-center justify-between border-b border-[var(--admin-border)]">
            <div>
              <h2 className="text-base font-semibold text-[var(--admin-text)]">Recent Invoices</h2>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                Recent billing and payment tracking
              </p>
            </div>
            <Link
              href="/admin/invoices"
              className="text-xs font-medium text-[var(--admin-accent-text)] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {invoices.slice(0, 5).length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)] text-center py-10">
                No recent invoices logged.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--admin-surface-muted)] text-xs font-medium text-[var(--admin-text-muted)]">
                  <tr>
                    <th className="px-5 py-2.5">Invoice</th>
                    <th className="px-4 py-2.5">Client</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {invoices.slice(0, 5).map((invoice: any) => {
                    const isPaid = invoice.status === 'Paid';
                    return (
                      <tr key={invoice.id} className="hover:bg-[var(--admin-surface-hover)] transition-colors">
                        <td className="px-5 py-3 font-medium text-[var(--admin-text)] whitespace-nowrap">
                          {invoice.invoice_number}
                        </td>
                        <td className="px-4 py-3 text-[var(--admin-text-secondary)] truncate max-w-[160px]">
                          {invoice.clients?.business_name || invoice.clients?.name || 'TBD Client'}
                        </td>
                        <td className="px-4 py-3 font-medium text-[var(--admin-text)] whitespace-nowrap tabular-nums">
                          ₹{Number(invoice.total_amount || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                              isPaid ? 'admin-badge-green' : 'admin-badge-amber'
                            }`}
                          >
                            {invoice.status || 'Pending'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
