# EmailJS templates for BMC

The API sends mail through [EmailJS REST API](https://www.emailjs.com/docs/rest-api/send/) using **one template ID per logical email** (set in `.env`).

## 1. EmailJS dashboard setup

1. Create an account at [emailjs.com](https://www.emailjs.com/).
2. **Email Services** → Add service (e.g. Gmail) → note `service_id`.
3. **Account** → **API keys**:
   - **Public Key** → `EMAILJS_PUBLIC_KEY`
   - **Private Key** (recommended for server) → `EMAILJS_PRIVATE_KEY`
4. For **each** template below: **Email Templates** → Create template → paste the matching `.html` into the content area.

### Template settings (all transactional templates)

| Field | Value |
|--------|--------|
| **To email** | `{{to_email}}` |
| **From name** | Your clinic name (or use service default) |
| **Subject** | Use the **Subject line** shown under each template below (you can use `{{...}}` variables in the subject in EmailJS). |

5. Copy each template’s **Template ID** into `backend/.env` (see `backend/.env.example`).

## 2. Template variable reference

| Template key (`.env` suffix) | Parameters sent by the API |
|-----------------------------|----------------------------|
| `WELCOME_PATIENT` | `to_email`, `patient_first_name`, `app_url`, `clinic_name` |
| `DOCTOR_APPLIED` | `to_email`, `doctor_first_name`, `doctor_last_name` |
| `DOCTOR_APPROVED` | `to_email`, `doctor_first_name`, `doctor_last_name`, `app_url` |
| `DOCTOR_REJECTED` | `to_email`, `doctor_first_name`, `doctor_last_name` |
| `APPOINTMENT_BOOKED` | `to_email`, `patient_first_name`, `appointment_date`, `appointment_time`, `clinic_name` |
| `APPOINTMENT_STATUS` | `to_email`, `patient_first_name`, `appointment_date`, `appointment_time`, `status_label`, `detail_message`, `clinic_name` |
| `APPOINTMENT_REMINDER` | `to_email`, `patient_first_name`, `appointment_date`, `appointment_time`, `clinic_name` |

Optional: set `EMAILJS_TEMPLATE_DEFAULT` to a single template ID only if you intentionally use one template for everything (not recommended).

## 3. Files in this folder

| File | Use in EmailJS |
|------|------------------|
| `welcome-patient.html` | Template: welcome / patient registration |
| `doctor-applied.html` | Doctor submitted application |
| `doctor-approved.html` | Admin approved doctor |
| `doctor-rejected.html` | Admin rejected doctor |
| `appointment-booked.html` | Patient submitted booking request |
| `appointment-status.html` | Doctor confirmed / rejected / updated appointment |
| `appointment-reminder.html` | Cron reminder (day before) |

Paste the **inner** HTML into the template editor (EmailJS supports HTML emails).

## 4. Backend env

See `backend/.env.example` for:

- `EMAILJS_SERVICE_ID`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY`
- `EMAILJS_TEMPLATE_*` for each template above
- `EMAIL_ENABLED=true`
- `CLINIC_NAME` (optional, defaults to Bayram Medical Center)

If EmailJS is not configured, the API logs and skips sending (non-fatal).
