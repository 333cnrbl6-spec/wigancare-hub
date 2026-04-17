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

const grantFields = [
  { name: 'title', label: 'Grant/Benefit Name', required: true },
  { name: 'client_name', label: 'Client Name' },
  { name: 'type', label: 'Type', type: 'select', required: true, options: [
    { value: 'attendance_allowance', label: 'Attendance Allowance' },
    { value: 'pension_credit', label: 'Pension Credit' },
    { value: 'council_tax_reduction', label: 'Council Tax Reduction' },
    { value: 'winter_fuel', label: 'Winter Fuel Payment' },
    { value: 'household_support', label: 'Household Support Fund' },
    { value: 'benevolent_fund', label: 'Benevolent Fund' },
    { value: 'carers_allowance', label: "Carer's Allowance" },
    { value: 'pip', label: 'PIP' },
    { value: 'blue_badge', label: 'Blue Badge' },
    { value: 'other', label: 'Other' },
  ]},
  { name: 'amount', label: 'Amount (£)', type: 'number' },
  { name: 'status', label: 'Status', type: 'select', defaultValue: 'applied', options: [
    { value: 'applied', label: 'Applied' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'pending_info', label: 'Pending Info' },
    { value: 'awarded', label: 'Awarded' },
    { value: 'closed', label: 'Closed' },
  ]},
  { name: 'date_applied', label: 'Date Applied', type: 'date' },
  { name: 'date_resolved', label: 'Date Resolved', type: 'date' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
];

const columns = [
  { header: 'Title', cell: (row) => <span className="font-medium">{row.title}</span> },
  { header: 'Client', accessor: 'client_name' },
  { header: 'Type', cell: (row) => <span className="capitalize text-xs">{(row.type || '').replace(/_/g, ' ')}</span> },
  { header: 'Amount', cell: (row) => row.amount ? `£${row.amount.toLocaleString()}` : '—' },
  { header: 'Applied', cell: (row) => row.date_applied ? format(new Date(row.date_applied), 'dd MMM yyyy') : '—' },
  { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
];

export default function Grants() {
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const queryClient = useQueryClient();

  const { data: grants = [], isLoading } = useQuery({
    queryKey: ['grants'],
    queryFn: () => base44.entities.Grant.list('-created_date', 200),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => editing
      ? base44.entities.Grant.update(editing.id, data)
      : base44.entities.Grant.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grants'] });
      setDialogOpen(false);
      setEditing(null);
    },
  });

  const filtered = grants.filter(g =>
    g.title?.toLowerCase().includes(search.toLowerCase()) ||
    g.client_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Grants & Benefits" description={`${grants.length} applications`}>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Add Grant
        </Button>
      </PageHeader>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search grants..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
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
        title={editing ? 'Edit Grant' : 'Add Grant'}
        fields={grantFields}
        initialData={editing}
        onSubmit={(data) => saveMutation.mutate(data)}
        isSubmitting={saveMutation.isPending}
      />
    </div>
  );
}