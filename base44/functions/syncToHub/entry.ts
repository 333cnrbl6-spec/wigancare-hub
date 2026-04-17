import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const BRANCH_API_KEY = 'auk_WGN_w1g4n_2026_hub_k3y_x6z';
const BRANCH_ID = 'wigan';
const BRANCH_NAME = 'Age UK Wigan';
const HUB_SYNC_URL = 'https://app.base44.com/api/apps/69e20cef658590cb2c64169c/functions/receiveBranchSync';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Calculate the reporting period (previous month)
    const now = new Date();
    const reportMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const periodLabel = reportMonth.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
    const periodStart = reportMonth.toISOString().split('T')[0];
    const periodEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

    // Gather stats using service role
    const clients = await base44.asServiceRole.entities.Client.list();
    const volunteers = await base44.asServiceRole.entities.Volunteer.list();
    const jobs = await base44.asServiceRole.entities.Job.list();
    const sessions = await base44.asServiceRole.entities.Session.list();
    const grants = await base44.asServiceRole.entities.Grant.list();

    const activeClients = clients.filter(c => c.status === 'active').length;
    const activeVolunteers = volunteers.filter(v => v.status === 'active').length;
    const completedJobs = jobs.filter(j => j.status === 'completed').length;
    const pendingJobs = jobs.filter(j => j.status === 'pending' || j.status === 'assigned').length;
    const activeSessions = sessions.filter(s => s.status === 'active').length;
    const totalAttendees = sessions.filter(s => s.status === 'active').reduce((sum, s) => sum + (s.attendees_count || 0), 0);
    const approvedGrants = grants.filter(g => g.status === 'approved' || g.status === 'awarded');
    const totalGrantValue = approvedGrants.reduce((sum, g) => sum + (g.amount || 0), 0);
    const totalVolunteerHours = volunteers.reduce((sum, v) => sum + (v.hours_this_month || 0), 0);

    const stats = {
      branch_id: BRANCH_ID,
      branch_name: BRANCH_NAME,
      period: periodLabel,
      period_start: periodStart,
      period_end: periodEnd,
      synced_at: now.toISOString(),
      data: {
        clients: {
          total: clients.length,
          active: activeClients,
          new_this_period: clients.filter(c => {
            const created = new Date(c.created_date);
            return created >= reportMonth && created <= new Date(now.getFullYear(), now.getMonth(), 0);
          }).length
        },
        volunteers: {
          total: volunteers.length,
          active: activeVolunteers,
          total_hours_this_month: totalVolunteerHours
        },
        jobs: {
          total: jobs.length,
          completed: completedJobs,
          pending: pendingJobs
        },
        sessions: {
          total: sessions.length,
          active: activeSessions,
          total_attendees: totalAttendees
        },
        grants: {
          total_applications: grants.length,
          approved: approvedGrants.length,
          total_value_awarded: totalGrantValue
        }
      }
    };

    // Send to Hub
    const hubResponse = await fetch(HUB_SYNC_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Branch-API-Key': BRANCH_API_KEY
      },
      body: JSON.stringify(stats)
    });

    const responseCode = hubResponse.status;
    const syncStatus = responseCode >= 200 && responseCode < 300 ? 'success' : 'failed';
    let errorMessage = null;

    if (syncStatus === 'failed') {
      const text = await hubResponse.text();
      errorMessage = `HTTP ${responseCode}: ${text}`;
    }

    // Log the sync
    await base44.asServiceRole.entities.SyncLog.create({
      sync_date: now.toISOString(),
      status: syncStatus,
      period: periodLabel,
      stats_snapshot: stats.data,
      response_code: responseCode,
      error_message: errorMessage
    });

    return Response.json({
      success: syncStatus === 'success',
      period: periodLabel,
      stats: stats.data,
      response_code: responseCode,
      error: errorMessage
    });

  } catch (error) {
    // Log the failed sync
    const now = new Date();
    const reportMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const periodLabel = reportMonth.toLocaleString('en-GB', { month: 'long', year: 'numeric' });

    await base44.asServiceRole.entities.SyncLog.create({
      sync_date: now.toISOString(),
      status: 'failed',
      period: periodLabel,
      response_code: 0,
      error_message: error.message
    });

    return Response.json({ error: error.message }, { status: 500 });
  }
});