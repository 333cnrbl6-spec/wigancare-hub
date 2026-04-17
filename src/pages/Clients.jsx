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

const clientFields = [
  { name: 'full_name', label: 'Full Name', required: true, placeholder: 'e.g. Margaret Smith' },
  { name: 'date_of_birth', label: 'Date of Birth', type: 'date' },
  { name: 'age', label: 'Age', type: 'number' },
  { name: 'phone', label: 'Phone', placeholder: '01onal number' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'address', label: 'Address', placeholder: 'Street address' },
  { name: 'postcode', label: 'Postcode', required: true, placeholder: 'WN1 1AA' },
  { name: 'referral_source', label: 'Referral Source', type: 'select', options: [
    { value: 'self_referral', label: 'Self Referral' },
    { value: 'gp', label: 'GP' },
    { value: 'social_services', label: 'Social Services' },
    { value: 'family', label: 'Family' },
    { value: 'hospital', label: 'Hospital' },
    { value: 'other_charity', label: 'Other Charity' },
    { value: 'council', label: 'Council' },
    { value: 'other', label: 'Other' },
  ]},
  { name: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'waiting_list', label: 'Waiting List' },
    { value: 'discharged', label: 'Discharged' },
  ]},
  { name: 'emergency_contact', label: 'Emergency Contact', placeholder: 'Name and phone' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

const columns = [
  { header: 'Name', cell: (row) => <span className="font-medium">{row.full_name}</span> },
  { header: 'Age', accessor: 'age' },
  { header: 'Postcode', accessor: 'postcode' },
  { header: 'Referral', cell: (row) => <span className="capitalize text-xs">{(row.referral_source || '').replace(/_/g, ' ')}</span> },
  { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
];

export default function Clients() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list('-created_date', 200),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.Client.update(editing.id, data)
      : base44.entities.Client.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setDialogOpen(false);
      setEditing(null);
    },
  });

  const filtered = clients.filter(c =>
    c.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.postcode?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Clients" description={`${clients.length} clients registered`}>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Client
        </Button>
      </PageHeader>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search name or postcode..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        onRowClick={(row) => { setEditing(row); setDialogOpen(true); }}
        emptyMessage="No clients found"
      />

      <EntityFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? 'Edit Client' : 'Add Client'}
        fields={clientFields}
        initialData={editing}
        onSubmit={(data) => saveMutation.mutate(data)}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}