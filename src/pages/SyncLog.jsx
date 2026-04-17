import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import PageHeader from '@/components/shared/PageHeader';
import DataTable from '@/components/shared/DataTable';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';

const columns = [
  { header: 'Date', cell: (row) => row.sync_date ? format(new Date(row.sync_date), 'dd MMM yyyy HH:mm') : '—' },
  { header: 'Period', accessor: 'period' },
  { header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  { header: 'Response', cell: (row) => row.response_code || '—' },
  { header: 'Error', cell: (row) => row.error_message ? (
    <span className="text-xs text-destructive truncate block max-w-xs">{row.error_message}</span>
  ) : '—' },
];

export default function SyncLogPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['syncLogs'],
    queryFn: () => base44.entities.SyncLog.list('-created_date', 100),
  });

  const syncMutation = useMutation({
    mutationFn: () => base44.functions.invoke('syncToHub', {}),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['syncLogs'] });
      toast({
        title: response.data?.success ? 'Sync successful' : 'Sync completed with issues',
        description: `Period: ${response.data?.period || 'Unknown'}`,
      });
    },
    onError: (error) => {
      queryClient.invalidateQueries({ queryKey: ['syncLogs'] });
      toast({
        title: 'Sync failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const [selectedLog, setSelectedLog] = useState(null);

  return (
    <div className="space-y-4">
      <PageHeader title="Sync Log" description="Monthly sync history to Age UK Network Hub">
        <Button
          onClick={() => syncMutation.mutate()}
          disabled={syncMutation.isPending}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
          {syncMutation.isPending ? 'Syncing...' : 'Sync Now'}
        </Button>
      </PageHeader>

      <DataTable
        columns={columns}
        data={logs}
        isLoading={isLoading}
        onRowClick={(row) => setSelectedLog(row)}
        emptyMessage="No sync logs yet"
      />

      {selectedLog?.stats_snapshot && (
        <Card className="p-5">
          <h3 className="font-heading font-semibold mb-3">Stats Snapshot — {selectedLog.period}</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 text-sm">
            {Object.entries(selectedLog.stats_snapshot).map(([category, values]) => (
              <div key={category} className="p-3 bg-muted rounded-lg">
                <p className="font-semibold capitalize mb-1">{category}</p>
                {typeof values === 'object' && values !== null ? (
                  Object.entries(values).map(([k, v]) => (
                    <p key={k} className="text-xs text-muted-foreground">
                      {k.replace(/_/g, ' ')}: <span className="text-foreground font-medium">{typeof v === 'number' ? v.toLocaleString() : v}</span>
                    </p>
                  ))
                ) : (
                  <p className="text-xs text-foreground">{String(values)}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}