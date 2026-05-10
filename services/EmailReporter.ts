import { generateSummary, SummaryReport } from './SummaryService.js';
import { getAllProviderHealth } from './ProviderHealthService.js';
import { query } from '../lib/db.js';

export interface EmailConfig {
  enabled: boolean;
  recipients: string[];
  frequency: 'daily' | 'weekly' | 'monthly';
  schedule: {
    day: string;
    time: string;
    timezone: string;
  };
  template: string;
  headerText: string;
  footerText: string;
}

export let currentEmailConfig: EmailConfig = {
  enabled: true,
  recipients: ['team@example.com'],
  frequency: 'weekly',
  schedule: {
    day: 'Monday',
    time: '09:00',
    timezone: 'UTC'
  },
  template: 'weekly-summary',
  headerText: "Good morning Team,\n\nPlease find this week's GenAI operational summary below.",
  footerText: "Generated automatically by GenAI Metrics Hub"
};

export function updateEmailConfig(newConfig: Partial<EmailConfig>) {
  currentEmailConfig = { ...currentEmailConfig, ...newConfig };
}

export async function buildWeeklyEmailReport(fromCurrent: string, toCurrent: string, fromPrevious: string, toPrevious: string): Promise<string> {
  const summaryReport = await generateSummary(fromCurrent, toCurrent, fromPrevious, toPrevious);
  const healthList = getAllProviderHealth();

  const reportHtml = renderTemplate(summaryReport, healthList, fromCurrent, toCurrent);
  return reportHtml;
}

function renderTemplate(summary: SummaryReport, health: any[], from: string, to: string): string {
  const isGrowthPositive = summary.summary.growth_pct !== null && summary.summary.growth_pct >= 0;
  
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background-color: #0f172a; padding: 32px 24px; text-align: center; color: white;">
        <h1 style="margin: 0; font-size: 24px; font-weight: 800; tracking: -0.025em;">GenAI Metrics Platform</h1>
        <p style="margin: 8px 0 0; font-size: 14px; color: #94a3b8; font-weight: 500; text-transform: uppercase; letter-spacing: 0.1em;">Weekly Operational Report</p>
        <p style="margin: 16px 0 0; font-size: 13px; color: #64748b;">${from} to ${to}</p>
      </div>

      <div style="padding: 24px;">
        <div style="display: flex; gap: 16px; margin-bottom: 24px;">
          <div style="flex: 1; padding: 16px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #f1f5f9; text-align: center;">
            <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase;">Total Usage</p>
            <p style="margin: 4px 0 0; font-size: 20px; font-weight: 700; color: #0f172a;">${summary.summary.total_usage.toLocaleString()}</p>
          </div>
          <div style="flex: 1; padding: 16px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #f1f5f9; text-align: center;">
            <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase;">Growth</p>
            <p style="margin: 4px 0 0; font-size: 20px; font-weight: 700; color: ${isGrowthPositive ? '#059669' : '#e11d48'};">
              ${summary.summary.growth_pct !== null ? (isGrowthPositive ? '+' : '') + summary.summary.growth_pct + '%' : 'N/A'}
            </p>
          </div>
          <div style="flex: 1; padding: 16px; background-color: #f8fafc; border-radius: 8px; border: 1px solid #f1f5f9; text-align: center;">
            <p style="margin: 0; font-size: 11px; color: #64748b; font-weight: 700; text-transform: uppercase;">Error Rate</p>
            <p style="margin: 4px 0 0; font-size: 20px; font-weight: 700; color: #0f172a;">${summary.summary.error_rate_pct}%</p>
          </div>
        </div>

        <h2 style="font-size: 14px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 12px;">Weekly Highlights</h2>
        <ul style="margin: 0; padding: 0; list-style: none;">
          ${summary.highlights.map(h => `
            <li style="padding: 10px 0; border-bottom: 1px solid #f8fafc; font-size: 14px; display: flex; align-items: center;">
              <span style="color: #3b82f6; margin-right: 8px;">•</span>
              <span style="font-weight: 500;">${h}</span>
            </li>
          `).join('')}
        </ul>

        <h2 style="font-size: 14px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin: 24px 0 12px;">Top Applications</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="text-align: left; background-color: #f8fafc;">
              <th style="padding: 8px; border: 1px solid #f1f5f9; color: #64748b; font-size: 11px; text-transform: uppercase;">App</th>
              <th style="padding: 8px; border: 1px solid #f1f5f9; color: #64748b; font-size: 11px; text-transform: uppercase;">Growth</th>
              <th style="padding: 8px; border: 1px solid #f1f5f9; color: #64748b; font-size: 11px; text-transform: uppercase;">Health</th>
            </tr>
          </thead>
          <tbody>
            ${summary.apps.map(app => `
              <tr>
                <td style="padding: 10px 8px; border: 1px solid #f1f5f9; font-weight: 600;">${app.name}</td>
                <td style="padding: 10px 8px; border: 1px solid #f1f5f9; color: ${app.growth_pct >= 0 ? '#059669' : '#e11d48'}; font-weight: 600;">
                  ${app.growth_pct !== null ? (app.growth_pct >= 0 ? '+' : '') + app.growth_pct + '%' : '-'}
                </td>
                <td style="padding: 10px 8px; border: 1px solid #f1f5f9;">
                  <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; background-color: ${app.health?.status === 'healthy' ? '#ecfdf5' : '#fff1f2'}; color: ${app.health?.status === 'healthy' ? '#059669' : '#e11d48'};">
                    ${app.health?.status || 'N/A'}
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #f1f5f9; text-align: center;">
          <p style="margin: 0; font-size: 12px; color: #94a3b8;">Generated automatically by the GenAI Metrics Platform V1.</p>
          <a href="#" style="display: inline-block; margin-top: 12px; font-size: 12px; color: #3b82f6; text-decoration: none; font-weight: 600;">Open Dashboard →</a>
        </div>
      </div>
    </div>
  `;
}

export async function sendWeeklyReport(html: string, recipients: string[] = currentEmailConfig.recipients) {
  const start = Date.now();
  console.log('--- START EMAIL DISPATCH ---');
  console.log('Recipients:', recipients.join(', '));
  
  const isDemoMode = process.env.DEMO_MODE !== 'false' && (process.env.DEMO_MODE === 'true' || (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('127.0.0.1')));
  
  if (!isDemoMode) {
    try {
      await query(`INSERT INTO email_delivery_runs (status, recipient_count) VALUES ('running', $1)`, [recipients.length]);
      const { rows } = await query(`SELECT run_id FROM email_delivery_runs ORDER BY started_at DESC LIMIT 1`);
      const runId = rows[0]?.run_id;
      
      // Mock email sending integration
      console.log('Sending HTML Report...');
      
      if (runId) {
        const duration = Date.now() - start;
        await query(`
          UPDATE email_delivery_runs 
          SET status = 'success', completed_at = CURRENT_TIMESTAMP, duration_ms = $1
          WHERE run_id = $2
        `, [duration, runId]);
      }
    } catch (e: any) {
       console.error('Email Dispatch Failed:', e.message);
       try {
         const { rows } = await query(`SELECT run_id FROM email_delivery_runs WHERE status = 'running' ORDER BY started_at DESC LIMIT 1`);
         const runId = rows[0]?.run_id;
         if (runId) {
            await query(`
              UPDATE email_delivery_runs 
              SET status = 'failed', completed_at = CURRENT_TIMESTAMP, failure_reason = $1 
              WHERE run_id = $2
            `, [e.message, runId]);
         }
       } catch (inner) {}
    }
  } else {
    console.log('DEMO MODE: Email report generated (not sent via SMTP)');
    console.log(html.substring(0, 500) + '...');
  }
  
  console.log('--- END EMAIL DISPATCH ---');
}
