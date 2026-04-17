import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Users, Heart, Briefcase, Calendar, PoundSterling, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import PageHeader from '@/components/shared/PageHeader';
import StatCard from '@/components/shared/StatCard';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';

export default function Dashboard() {
  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list(),
  });
  const { data: volunteers = [] } = useQuery({
    queryKey: ['volunteers'],
    queryFn: () => base44.entities.Volunteer.list(),
  });
  const { data: jobs = [] } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => base44.entities.Job.list('-created_date', 50),
  });
  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.Session.list(),
  });
  const { data: grants = [] } = useQuery({
    queryKey: ['grants'],
    queryFn: () => base44.entities.Grant.list(),
  });

  const activeClients = clients.filter(c => c.status === 'active').length;
  const activeVolunteers = volunteers.filter(v => v.status === 'active').length;
  const pendingJobs = jobs.filter(j => j.status === 'pending' || j.status === 'assigned').length;
  const completedJobs = jobs.filter(j => j.status === 'completed').length;
  const activeSessions = sessions.filter(s => s.status === 'active').length;
  const totalAttendees = sessions.filter(s => s.status === 'active').reduce((sum, s) => sum + (s.attendees_count || 0), 0);
  const totalGrantValue = grants.filter(g => g.status === 'approved' || g.status === 'awarded').reduce((sum, g) => sum + (g.amount || 0), 0);

  const recentJobs = jobs.slice(0, 6);
  const urgentJobs = jobs.filter(j => j.priority === 'urgent' && j.status !== 'completed' && j.status !== 'cancelled');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Age UK Wigan — Operations overview"
      />

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Active Clients" value={activeClients} icon={Users} trend={`${clients.length} total`} />
        <StatCard label="Volunteers" value={activeVolunteers} icon={Heart} trend={`${volunteers.length} total`} />
        <StatCard label="Pending Jobs" value={pendingJobs} icon={Clock} trend={`${completedJobs} completed`} />
        <StatCard label="Jobs Done" value={completedJobs} icon={CheckCircle2} trend={`${jobs.length} total`} />
        <StatCard label="Sessions" value={activeSessions} icon={Calendar} trend={`${totalAttendees} attendees`} />
        <StatCard label="Grants Awarded" value={`£${totalGrantValue.toLocaleString()}`} icon={PoundSterling} trend={`${grants.length} applications`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Jobs */}
        <Card className="lg:col-span-2 p-5">
          <h2 className="font-heading font-semibold text-lg mb-4">Recent Jobs</h2>
          <div className="space-y-3">
            {recentJobs.map(job => (
              <div key={job.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{job.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {job.client_name && `${job.client_name} · `}{job.type?.replace(/_/g, ' ')}
                    {job.scheduled_date && ` · ${format(new Date(job.scheduled_date), 'dd MMM')}`}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  <StatusBadge status={job.priority} />
                  <StatusBadge status={job.status} />
                </div>
              </div>
            ))}
            {recentJobs.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center">No jobs yet</p>
            )}
          </div>
        </Card>

        {/* Urgent / Alerts */}
        <Card className="p-5">
          <h2 className="font-heading font-semibold text-lg mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-accent" />
            Alerts
          </h2>
          <div className="space-y-3">
            {urgentJobs.length > 0 ? urgentJobs.map(job => (
              <div key={job.id} className="p-3 rounded-lg bg-red-50 border border-red-100">
                <p className="text-sm font-medium text-red-800">{job.title}</p>
                <p className="text-xs text-red-600 mt-0.5">{job.client_name} · Urgent</p>
              </div>
            )) : (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                <p className="text-sm font-medium text-emerald-800">All clear</p>
                <p className="text-xs text-emerald-600 mt-0.5">No urgent items right now</p>
              </div>
            )}

            {/* Session summary */}
            <div className="mt-4 pt-4 border-t">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Active Sessions</h3>
              {sessions.filter(s => s.status === 'active').slice(0, 4).map(s => (
                <div key={s.id} className="flex items-center justify-between py-1.5">
                  <p className="text-sm truncate">{s.name}</p>
                  <span className="text-xs text-muted-foreground">{s.attendees_count || 0} ppl</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}