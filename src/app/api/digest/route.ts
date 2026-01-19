import { NextRequest, NextResponse } from 'next/server';
import { getDataOrchestrator } from '@/lib/adapters/DataOrchestrator';
import { generateDemoData } from '@/lib/adapters/MockAdapter';
import { buildAllComparisons } from '@/lib/pricing/basis';
import { detectRegime } from '@/lib/analysis/regime';
import { generateAlerts } from '@/lib/analysis/alerts';
import { generateTodayBrief } from '@/lib/analysis/brief';
import { generateSuggestedMoves, formatMagnitude, getActionDisplay } from '@/lib/analysis/moves';
import { audit } from '@/lib/audit';
import { format } from 'date-fns';

// Force dynamic rendering (uses request.headers)
export const dynamic = 'force-dynamic';

/**
 * EMAIL DIGEST API - FIX 6
 * 
 * Generates and sends daily digest email.
 * Called by Vercel Cron at 5:30 AM AEST.
 * 
 * Configure recipient in environment variable: EMAIL_RECIPIENTS
 * Configure SMTP in environment variables.
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }
    
    // Get current data
    const orchestrator = getDataOrchestrator();
    const { prices, isLive } = await orchestrator.fetchAllPrices();
    const { historicalPrices } = await generateDemoData(); // Historical for comparison
    
    // Generate analysis
    const comparisons = buildAllComparisons(prices);
    const regime = detectRegime(prices, historicalPrices);
    const alerts = generateAlerts(comparisons, prices, historicalPrices, regime);
    const brief = generateTodayBrief(comparisons, prices, historicalPrices, regime, alerts);
    const moves = generateSuggestedMoves(comparisons, prices, historicalPrices, regime);
    
    // Build email content
    const emailContent = buildDigestEmail({
      date: new Date(),
      brief,
      moves,
      alerts,
      regime,
      isLive,
      appUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://your-app.vercel.app',
    });
    
    // Get recipients
    const recipients = (process.env.EMAIL_RECIPIENTS || '').split(',').filter(Boolean);
    
    if (recipients.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Digest generated but no EMAIL_RECIPIENTS configured',
        preview: emailContent,
      });
    }
    
    // Send email (requires SMTP configuration)
    // For MVP, we'll just return the content - actual sending requires Resend/SendGrid/etc.
    const sent = await sendEmail({
      to: recipients,
      subject: `Stock Yield Daily Digest - ${format(new Date(), 'EEEE d MMMM')}`,
      html: emailContent.html,
      text: emailContent.text,
    });
    
    if (sent) {
      audit.emailSent('daily_digest', recipients.length);
    }
    
    return NextResponse.json({
      success: sent,
      message: sent 
        ? `Digest sent to ${recipients.length} recipients`
        : 'Email sending not configured',
      recipients: recipients.length,
      preview: emailContent.text.substring(0, 500) + '...',
    });
    
  } catch (error) {
    console.error('Digest error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

/**
 * Build email content
 */
function buildDigestEmail(data: {
  date: Date;
  brief: any;
  moves: any[];
  alerts: any[];
  regime: any;
  isLive: boolean;
  appUrl: string;
}): { html: string; text: string } {
  const { date, brief, moves, alerts, regime, isLive, appUrl } = data;
  
  // Get top moves (non-hold)
  const activeMoves = moves.filter(m => m.action !== 'hold').slice(0, 6);
  
  // Get critical alerts
  const criticalAlerts = alerts.filter(a => a.severity === 'critical' && !a.acknowledged);
  
  // Build text version
  const textLines = [
    `STOCK YIELD DAILY DIGEST - ${format(date, 'EEEE, d MMMM yyyy')}`,
    ``,
    `=== TODAY'S BRIEF ===`,
    ``,
    `Market Regime: ${regime.current.replace('_', ' ').toUpperCase()}`,
    `Confidence: ${regime.confidence}%`,
    ``,
    ...brief.bullets.map((b: any) => `• ${b.text}`),
    ``,
    `=== SUGGESTED MOVES ===`,
    ``,
  ];
  
  if (activeMoves.length > 0) {
    for (const move of activeMoves) {
      const action = getActionDisplay(move.action);
      textLines.push(
        `${move.region} ${move.category}: ${action.label} ${formatMagnitude(move.magnitude)}`,
        `  -> ${move.reasons[0]}`,
        ``
      );
    }
  } else {
    textLines.push(`No active recommendations - Hold across all regions.`, ``);
  }
  
  textLines.push(`=== ALERTS ===`, ``);
  
  if (criticalAlerts.length > 0) {
    for (const alert of criticalAlerts) {
      textLines.push(`⚠️ ${alert.title}`, `   ${alert.description}`, ``);
    }
  } else {
    textLines.push(`No critical alerts.`, ``);
  }
  
  textLines.push(
    `---`,
    `View full dashboard: ${appUrl}`,
    `Data: ${isLive ? 'Live' : 'Demo/Fallback'}`,
    ``,
    `This is an automated email from Stock Yield.`,
  );
  
  const text = textLines.join('\n');
  
  // Build HTML version (simple, professional)
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333; }
    .header { background: #1f2937; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .header h1 { margin: 0; font-size: 24px; }
    .header p { margin: 5px 0 0; opacity: 0.8; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .section { background: white; padding: 16px; border-radius: 8px; margin-bottom: 16px; border: 1px solid #e5e7eb; }
    .section h2 { margin: 0 0 12px; font-size: 16px; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
    .regime { display: inline-block; padding: 4px 12px; border-radius: 4px; font-weight: 600; }
    .regime-supply { background: #d1fae5; color: #065f46; }
    .regime-demand { background: #fee2e2; color: #991b1b; }
    .regime-neutral { background: #e5e7eb; color: #374151; }
    .move { padding: 8px 0; border-bottom: 1px solid #f3f4f6; }
    .move:last-child { border-bottom: none; }
    .move-action { font-weight: 600; }
    .move-raise { color: #dc2626; }
    .move-lower { color: #16a34a; }
    .move-hold { color: #2563eb; }
    .alert { padding: 8px 12px; background: #fef3c7; border-left: 4px solid #f59e0b; margin-bottom: 8px; }
    .footer { padding: 16px 20px; text-align: center; font-size: 12px; color: #6b7280; }
    .button { display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-weight: 600; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Stock Yield Daily Digest</h1>
    <p>${format(date, 'EEEE, d MMMM yyyy')}</p>
  </div>
  
  <div class="content">
    <div class="section">
      <h2>Market Regime</h2>
      <span class="regime regime-${regime.current.includes('supply') ? 'supply' : regime.current.includes('demand') ? 'demand' : 'neutral'}">
        ${regime.current.replace('_', ' ').toUpperCase()}
      </span>
      <span style="margin-left: 8px; color: #6b7280;">${regime.confidence}% confidence</span>
    </div>
    
    <div class="section">
      <h2>Today's Brief</h2>
      ${brief.bullets.map((b: any) => `<p style="margin: 4px 0;">• ${b.text}</p>`).join('')}
    </div>
    
    <div class="section">
      <h2>Suggested Moves</h2>
      ${activeMoves.length > 0 
        ? activeMoves.map(move => {
            const action = getActionDisplay(move.action);
            return `
              <div class="move">
                <span class="move-action move-${move.action}">${action.label}</span>
                <strong>${move.region}</strong> ${move.category}
                <span style="color: #6b7280;">${formatMagnitude(move.magnitude)}</span>
                <div style="font-size: 12px; color: #6b7280; margin-top: 4px;">${move.reasons[0]}</div>
              </div>
            `;
          }).join('')
        : '<p style="color: #6b7280;">No active recommendations - Hold across all regions.</p>'
      }
    </div>
    
    ${criticalAlerts.length > 0 ? `
      <div class="section">
        <h2>⚠️ Critical Alerts</h2>
        ${criticalAlerts.map(a => `
          <div class="alert">
            <strong>${a.title}</strong><br>
            ${a.description}
          </div>
        `).join('')}
      </div>
    ` : ''}
    
    <div style="text-align: center; padding: 20px 0;">
      <a href="${appUrl}" class="button">Open Dashboard</a>
    </div>
  </div>
  
  <div class="footer">
    <p>Data: ${isLive ? '🟢 Live' : '🟡 Demo/Fallback'}</p>
    <p>This is an automated email from Stock Yield.</p>
  </div>
</body>
</html>
  `.trim();
  
  return { html, text };
}

/**
 * Send email (placeholder - integrate with Resend/SendGrid/etc.)
 */
async function sendEmail(params: {
  to: string[];
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  // Check for email service configuration
  const resendApiKey = process.env.RESEND_API_KEY;
  
  if (!resendApiKey) {
    console.log('Email service not configured (RESEND_API_KEY missing)');
    return false;
  }
  
  try {
    // Using Resend (https://resend.com) - free tier available
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Stock Yield <noreply@stockyield.app>',
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });
    
    if (!response.ok) {
      const error = await response.text();
      console.error('Email send failed:', error);
      return false;
    }
    
    return true;
    
  } catch (error) {
    console.error('Email error:', error);
    return false;
  }
}
