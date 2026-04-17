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

const volunteerFields = [
  { name: 'full_name', label: 'Full Name', required: true },
  { name: 'phone', label: 'Phone' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'address', label: 'Address' },
  { name: 'postcode', label: 'Postcode' },
  { name: 'role', label: 'Role', type: 'select', required: true, options: [
    { value: 'befriender', label: 'Befriender' },
    { value: 'driver', label: 'Driver' },
    { value: 'digital_champion', label: 'Digital Champion' },
    { value: 'activity_leader', label: 'Activity Leader' },
    { value: 'admin_support', label: 'Admin Support' },
    { value: 'fundraiser', label: 'Fundraiser' },
    { value: 'gardener', label: 'Gardener' },
    { value: 'shopping_helper', label: 'Shopping Helper' },
    { value: 'general', label: 'General' },
  ]},
  { name: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'onboarding', label: 'Onboarding' },
    { value: 'on_leave', label: 'On Leave' },
  ]},
  { name: 'dbs_checked', label: 'DBS Checked', type: 'boolean', placeholder: 'DBS check completed' },
  { name: 'start_date', label: 'Start Date', type: 'date' },
  { name: 'hours_this_month', label: 'Hours This Month', type: 'number' },
  { name: 'total_hours', label: 'Total Hours', type: 'number' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

const columns = [
  { header: 'Name', cell: (row) => <span className="font-medium">{row.full_name}</span> },
  { header: 'Role', cell: (row) => <span className="capitalize text-xs">{(row.role || '').replace(/_/g, ' ')}</span> },
  { header: 'DBS', cell: (row) => (
    <span className={`text-xs font-medium ${row.dbs_checked ? 'text-emerald-600' : 'text-amber-600'}`}>
      {row.dbs_checked ? '✓ Checked' : 'Pending'}
    </span>
  )},
  { header: 'Hours/Month', cell: (row) => row.hours_this_month || 0 },
  { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
];

export default function Volunteers() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: volunteers = [], isLoading } = useQuery({
    queryKey: ['volunteers'],
    queryFn: () => base44.entities.Volunteer.list('-created_date', 200),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.Volunteer.update(editing.id, data)
      : base44.entities.Volunteer.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['volunteers'] });
      setDialogOpen(false);
      setEditing(null);
    },
  });

  const filtered = volunteers.filter(v =>
    v.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    v.role?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Volunteers" description={`${volunteers.length} volunteers registered`}>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Volunteer
        </Button>
      </PageHeader>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search name or role..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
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
        title={editing ? 'Edit Volunteer' : 'Add Volunteer'}
        fields={volunteerFields}
        initialData={editing}
        onSubmit={(data) => saveMutation.mutate(data)}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}