const EmailNotification = require('../models/EmailNotification');

const EMAILJS_API = 'https://api.emailjs.com/api/v1.0/email/send';

/** Maps logical names to env vars holding EmailJS template_id (e.g. welcome_patient → EMAILJS_TEMPLATE_WELCOME_PATIENT) */
function templateIdFor(logicalKey) {
  const envKey = `EMAILJS_TEMPLATE_${String(logicalKey).toUpperCase().replace(/\s/g, '_')}`;
  return process.env[envKey] || process.env.EMAILJS_TEMPLATE_DEFAULT || '';
}

/**
 * Send via EmailJS REST API (server-side; use private key as accessToken).
 * https://www.emailjs.com/docs/rest-api/send/
 */
async function sendTemplateEmail({ templateLogicalKey, to, params = {} }) {
  try {
    const enabled = process.env.EMAIL_ENABLED !== 'false';
    if (!enabled) {
      console.log('[email skipped]', { to, templateLogicalKey, params });
      return { skipped: true };
    }

    const serviceId = process.env.EMAILJS_SERVICE_ID;
    const publicKey = process.env.EMAILJS_PUBLIC_KEY;
    const privateKey = process.env.EMAILJS_PRIVATE_KEY;
    const templateId = templateIdFor(templateLogicalKey);

    if (!serviceId || !publicKey || !templateId) {
      console.warn('[email] EmailJS not fully configured; set EMAILJS_SERVICE_ID, EMAILJS_PUBLIC_KEY, and template IDs');
      console.log({ to, templateLogicalKey, params });
      return { skipped: true };
    }

    const body = {
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: {
        to_email: to,
        clinic_name: process.env.CLINIC_NAME || 'Bayram Medical Center',
        ...params,
      },
    };
    if (privateKey) {
      body.accessToken = privateKey;
    }

    const res = await fetch(EMAILJS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    if (!res.ok) {
      console.error('[email] EmailJS error', res.status, text);
      return { failed: true };
    }
    return { sent: true };
  } catch (e) {
    console.error('[email] send failed (non-fatal):', e.message);
    return { failed: true };
  }
}

/**
 * Doctor / admin notifications (not logged on Patient email_notifications).
 * templateLogicalKey: doctor_applied | doctor_approved | doctor_rejected
 */
async function sendMail({ to, template: templateLogicalKey, params = {} }) {
  return sendTemplateEmail({ templateLogicalKey, to, params });
}

const NOTIFY_TEMPLATE = {
  welcome: 'welcome_patient',
  appointment_request: 'appointment_booked',
  appointment_confirmed: 'appointment_status',
  appointment_rejected: 'appointment_status',
  appointment_update: 'appointment_status',
  appointment_reminder: 'appointment_reminder',
};

/**
 * Patient-triggered emails + DB log row.
 * Pass structured fields (see emailjs-templates/README.md).
 */
async function notifyPatientEmail(patientId, appointmentId, emailType, payload) {
  const { to, ...rest } = payload;
  if (!to) {
    console.warn('[email] notifyPatientEmail missing `to`');
    return;
  }

  const templateLogicalKey = NOTIFY_TEMPLATE[emailType] || 'appointment_status';
  const params = buildPatientTemplateParams(emailType, rest);

  let status = 'sent';
  try {
    const r = await sendTemplateEmail({ templateLogicalKey, to, params });
    if (r.skipped) status = 'skipped';
    if (r.failed) status = 'failed';
  } catch (e) {
    console.error('Email notify failed', e);
    status = 'failed';
  }

  await EmailNotification.create({
    patient_id: patientId,
    appointment_id: appointmentId || null,
    email_type: emailType,
    status: status === 'skipped' ? 'skipped' : status === 'failed' ? 'failed' : 'sent',
  });
}

function buildPatientTemplateParams(emailType, p) {
  const base = {
    patient_first_name: p.patient_first_name || 'there',
    appointment_date: p.appointment_date || '',
    appointment_time: p.appointment_time || '',
    app_url: p.app_url || process.env.CLIENT_URL || 'http://localhost:3000',
    clinic_name: p.clinic_name || process.env.CLINIC_NAME || 'Bayram Medical Center',
  };

  if (emailType === 'welcome') {
    return {
      patient_first_name: p.patient_first_name || base.patient_first_name,
      app_url: base.app_url,
      clinic_name: base.clinic_name,
    };
  }

  if (emailType === 'appointment_request') {
    return {
      ...base,
      patient_first_name: p.patient_first_name || base.patient_first_name,
      appointment_date: p.appointment_date || '',
      appointment_time: p.appointment_time || '',
    };
  }

  if (emailType === 'appointment_reminder') {
    return {
      ...base,
      patient_first_name: p.patient_first_name || base.patient_first_name,
      appointment_date: p.appointment_date || '',
      appointment_time: p.appointment_time || '',
    };
  }

  // confirmed / rejected / update
  const statusLabel = p.status_label || p.status || 'updated';
  return {
    ...base,
    patient_first_name: p.patient_first_name || base.patient_first_name,
    appointment_date: p.appointment_date || '',
    appointment_time: p.appointment_time || '',
    status_label: String(statusLabel),
    detail_message: p.detail_message || '',
  };
}

module.exports = { sendMail, sendTemplateEmail, notifyPatientEmail, templateIdFor };
