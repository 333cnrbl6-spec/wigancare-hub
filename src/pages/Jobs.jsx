import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import PageHeader from '@/components/shared/PageHeader';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import EntityFormDialog from '@/components/shared/EntityFormDialog';

const jobFields = [
  { name: 'title', label: 'Title', required: true, placeholder: 'Brief description of the job' },
  { name: 'client_name', label: 'Client Name', placeholder: 'Client name' },
  { name: 'volunteer_name', label: 'Volunteer Name', placeholder: 'Assigned volunteer' },
  { name: 'type', label: 'Type', type: 'select', required: true, options: [
    { value: 'befriending', label: 'Befriending' },
    { value: 'transport', label: 'Transport' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'gardening', label: 'Gardening' },
    { value: 'digital_support', label: 'Digital Support' },
    { value: 'form_filling', label: 'Form Filling' },
    { value: 'handyperson', label: 'Handyperson' },
    { value: 'welfare_check', label: 'Welfare Check' },
    { value: 'home_visit', label: 'Home Visit' },
    { value: 'phone_call', label: 'Phone Call' },
    { value: 'other', label: 'Other' },
  ]},
  { name: 'status', label: 'Status', type: 'select', defaultValue: 'pending', options: [
    { value: 'pending', label: 'Pending' },
    { value: 'assigned', label: 'Assigned' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
  ]},
  { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'medium', options: [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ]},
  { name: 'scheduled_date', label: 'Scheduled Date', type: 'date' },
  { name: 'completed_date', label: 'Completed Date', type: 'date' },
  { name: 'duration_hours', label: 'Duration (hours)', type: 'number' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

const columns = [
  { header: 'Title', cell: (row) => <span className="font-medium">{row.title}</span> },
  { header: 'Client', accessor: 'client_name' },
  { header: 'Type', cell: (row) => <span className="capitalize text-xs">{(row.type || '').replace(/_/g, ' ')}</span> },
  { header: 'Date', cell: (row) => row.scheduled_date ? format(new Date(row.scheduled_date), 'dd MMM yyyy') : '—' },
  { header: 'Priority', cell: (row) => <StatusBadge status={row.priority} /> },
  { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
];

export default function Jobs() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => base44.entities.Job.list('-created_date', 200),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.Job.update(editing.id, data)
      : base44.entities.Job.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      setDialogOpen(false);
      setEditing(null);
    },
  });

  const filtered = jobs.filter(j =>
    j.title?.toLowerCase().includes(search.toLowerCase()) ||
    j.client_name?.toLowerCase().includes(search.toLowerCase()) ||
    j.type?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Jobs" description={`${jobs.length} jobs tracked`}>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Job
        </Button>
      </PageHeader>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search jobs..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        onRowClick={(row) => { setEditing(row); setDialogOpen(true); }}
      />

      <EntityFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Edit Job' : 'Add Job'}
        fields={jobFields}
        initialData={editing}
        onSubmit={(data) => saveMutation.mutate(data)}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}