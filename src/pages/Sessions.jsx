import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/shared/PageHeader';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import EntityFormDialog from '@/components/shared/EntityFormDialog';

const sessionFields = [
  { name: 'name', label: 'Session Name', required: true, placeholder: 'e.g. Monday Coffee Morning' },
  { name: 'type', label: 'Type', type: 'select', required: true, options: [
    { value: 'social_group', label: 'Social Group' },
    { value: 'exercise_class', label: 'Exercise Class' },
    { value: 'digital_skills', label: 'Digital Skills' },
    { value: 'lunch_club', label: 'Lunch Club' },
    { value: 'craft_group', label: 'Craft Group' },
    { value: 'walking_group', label: 'Walking Group' },
    { value: 'coffee_morning', label: 'Coffee Morning' },
    { value: 'information_session', label: 'Information Session' },
    { value: 'support_group', label: 'Support Group' },
    { value: 'other', label: 'Other' },
  ]},
  { name: 'venue', label: 'Venue', placeholder: 'Venue name' },
  { name: 'address', label: 'Address', placeholder: 'Venue address' },
  { name: 'day_of_week', label: 'Day of Week', type: 'select', options: [
    { value: 'monday', label: 'Monday' },
    { value: 'tuesday', label: 'Tuesday' },
    { value: 'wednesday', label: 'Wednesday' },
    { value: 'thursday', label: 'Thursday' },
    { value: 'friday', label: 'Friday' },
    { value: 'saturday', label: 'Saturday' },
    { value: 'sunday', label: 'Sunday' },
  ]},
  { name: 'time', label: 'Time', placeholder: '10:00-12:00' },
  { name: 'capacity', label: 'Capacity', type: 'number' },
  { name: 'attendees_count', label: 'Attendees', type: 'number' },
  { name: 'leader', label: 'Session Leader' },
  { name: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: [
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'full', label: 'Full' },
  ]},
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

const columns = [
  { header: 'Name', cell: (row) => <span className="font-medium">{row.name}</span> },
  { header: 'Type', cell: (row) => <span className="capitalize text-xs">{(row.type || '').replace(/_/g, ' ')}</span> },
  { header: 'Venue', accessor: 'venue' },
  { header: 'Day', cell: (row) => <span className="capitalize">{row.day_of_week}</span> },
  { header: 'Time', accessor: 'time' },
  { header: 'Attendees', cell: (row) => `${row.attendees_count || 0}${row.capacity ? ` / ${row.capacity}` : ''}` },
  { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
];

export default function Sessions() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => base44.entities.Session.list('-created_date', 200),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.Session.update(editing.id, data)
      : base44.entities.Session.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      setDialogOpen(false);
      setEditing(null);
    },
  });

  const filtered = sessions.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.venue?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Sessions" description={`${sessions.length} sessions & groups`}>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Session
        </Button>
      </PageHeader>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search sessions..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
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
        title={editing ? 'Edit Session' : 'Add Session'}
        fields={sessionFields}
        initialData={editing}
        onSubmit={(data) => saveMutation.mutate(data)}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}