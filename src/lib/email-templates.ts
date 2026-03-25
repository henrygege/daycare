const APP_URL = process.env.AUTH_URL ?? 'https://littlestarsdaycare.com'

const baseStyle = `
  font-family: sans-serif;
  max-width: 600px;
  margin: 0 auto;
  color: #1a1a1a;
`

function wrapHtml(title: string, body: string): string {
  return `
    <div style="${baseStyle}">
      <div style="background-color: #2563eb; padding: 24px; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; color: #ffffff; font-size: 20px;">Little Stars Daycare</h1>
      </div>
      <div style="padding: 24px; background-color: #ffffff; border: 1px solid #e5e7eb; border-top: none;">
        <h2 style="margin-top: 0; color: #1a1a1a;">${title}</h2>
        ${body}
      </div>
      <div style="padding: 16px; background-color: #f9fafb; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <p style="margin: 0; color: #9a9a9a; font-size: 12px;">
          Little Stars Daycare &mdash; <a href="${APP_URL}" style="color: #2563eb;">${APP_URL}</a>
        </p>
      </div>
    </div>
  `
}

export function checkInEmailHtml(childName: string, time: string): string {
  return wrapHtml(
    'Child Checked In',
    `
      <p style="color: #4a4a4a;"><strong>${childName}</strong> has been checked in at <strong>${time}</strong>.</p>
      <p style="color: #4a4a4a;">You are receiving this notification because you are assigned to their room.</p>
    `
  )
}

export function checkOutEmailHtml(childName: string, time: string): string {
  return wrapHtml(
    'Child Checked Out',
    `
      <p style="color: #4a4a4a;"><strong>${childName}</strong> has been checked out at <strong>${time}</strong>.</p>
      <p style="color: #4a4a4a;">You are receiving this notification because you are assigned to their room.</p>
    `
  )
}

export function dailyReportEmailHtml(childName: string, childId: string, appUrl: string): string {
  const reportUrl = `${appUrl}/parent/children/${childId}`
  return wrapHtml(
    'Daily Report Ready',
    `
      <p style="color: #4a4a4a;">A daily report for <strong>${childName}</strong> has been posted.</p>
      <p style="color: #4a4a4a;">Log in to see today's activities, meals, mood, and more.</p>
      <a
        href="${reportUrl}"
        style="
          display: inline-block;
          background-color: #2563eb;
          color: #ffffff;
          text-decoration: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          margin: 16px 0;
        "
      >
        View Report
      </a>
    `
  )
}

export function incidentEmailHtml(childName: string, severity: string, description: string): string {
  const severityColor = severity === 'HIGH' ? '#dc2626' : severity === 'MEDIUM' ? '#d97706' : '#2563eb'
  return wrapHtml(
    'Incident Report Filed',
    `
      <p style="color: #4a4a4a;">An incident report has been filed for <strong>${childName}</strong>.</p>
      <p style="color: #4a4a4a;">
        <strong>Severity:</strong>
        <span style="color: ${severityColor}; font-weight: 600;">${severity}</span>
      </p>
      <p style="color: #4a4a4a;"><strong>Description:</strong></p>
      <p style="color: #4a4a4a; background-color: #f9fafb; padding: 12px; border-radius: 4px; border-left: 4px solid ${severityColor};">
        ${description}
      </p>
      <p style="color: #4a4a4a;">Please log in to the portal for more details.</p>
    `
  )
}

export function inviteEmailHtml(role: string, inviteUrl: string): string {
  const roleLabel = role === 'ADMIN' ? 'Administrator' : role === 'TEACHER' ? 'Teacher' : 'Parent'
  return wrapHtml(
    "You've been invited to Little Stars Daycare",
    `
      <p style="color: #4a4a4a;">
        You have been invited to join Little Stars Daycare as a <strong>${roleLabel}</strong>.
      </p>
      <p style="color: #4a4a4a;">
        Click the button below to create your account. This link will expire in 48 hours.
      </p>
      <a
        href="${inviteUrl}"
        style="
          display: inline-block;
          background-color: #2563eb;
          color: #ffffff;
          text-decoration: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          margin: 16px 0;
        "
      >
        Accept Invitation
      </a>
      <p style="color: #9a9a9a; font-size: 14px;">
        Or copy this link into your browser:<br />
        <a href="${inviteUrl}" style="color: #2563eb;">${inviteUrl}</a>
      </p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="color: #9a9a9a; font-size: 12px;">
        If you didn't expect this invitation, you can safely ignore this email.
      </p>
    `
  )
}
