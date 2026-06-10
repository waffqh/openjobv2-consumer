import dotenv from "dotenv";
dotenv.config();

import transporter from "./mailer.js";
import pool from "../database/pool.js";

export const sendApplicationNotification = async (payload) => {
  const { applicationId } = payload;

  const result = await pool.query(
    `SELECT
       a.created_at        AS applied_at,
       applicant.name      AS applicant_name,
       applicant.email     AS applicant_email,
       j.title             AS job_title,
       owner.name          AS owner_name,
       owner.email         AS owner_email
     FROM applications a
     JOIN users      applicant ON a.user_id     = applicant.id
     JOIN jobs       j         ON a.job_id      = j.id
     JOIN companies  c         ON j.company_id  = c.id
     JOIN users      owner     ON j.created_by     = owner.id
     WHERE a.id = $1`,
    [applicationId],
  );

  if (result.rows.length === 0) {
    throw new Error(`Application ${applicationId} not found`);
  }

  const {
    applied_at,
    applicant_name,
    applicant_email,
    job_title,
    owner_name,
    owner_email,
  } = result.rows[0];

  const appliedDate = new Date(applied_at).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "long",
    timeStyle: "short",
  });

  await transporter.sendMail({
    from: `"OpenJob" <${process.env.MAIL_USER}>`,
    to: owner_email,
    subject: `Lamaran Baru — ${job_title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1E3A5F; padding: 24px; border-radius: 8px 8px 0 0;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px;">OpenJob</h1>
        </div>

        <div style="background-color: #f9f9f9; padding: 24px; border: 1px solid #e0e0e0;">
          <p style="color: #333; font-size: 16px;">Halo <strong>${owner_name}</strong>,</p>
          <p style="color: #333; font-size: 16px;">
            Ada kandidat baru yang melamar posisi <strong>${job_title}</strong>.
          </p>

          <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
            <tr style="background-color: #D6EAF8;">
              <td style="padding: 10px 14px; font-weight: bold; color: #1E3A5F; width: 40%;">Nama Pelamar</td>
              <td style="padding: 10px 14px; color: #333;">${applicant_name}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; font-weight: bold; color: #1E3A5F;">Email Pelamar</td>
              <td style="padding: 10px 14px; color: #333;">${applicant_email}</td>
            </tr>
            <tr style="background-color: #D6EAF8;">
              <td style="padding: 10px 14px; font-weight: bold; color: #1E3A5F;">Tanggal Lamaran</td>
              <td style="padding: 10px 14px; color: #333;">${appliedDate}</td>
            </tr>
          </table>

          <p style="color: #666; font-size: 14px; margin-top: 24px;">
            Silakan login ke OpenJob untuk meninjau lamaran ini.
          </p>
        </div>

        <div style="background-color: #e0e0e0; padding: 12px 24px; border-radius: 0 0 8px 8px; text-align: center;">
          <p style="color: #999; font-size: 12px; margin: 0;">
            Email ini dikirim otomatis oleh OpenJob. Mohon tidak membalas email ini.
          </p>
        </div>
      </div>
    `,
  });

  console.log(
    `[mailer] Email sent to ${owner_email} for application ${applicationId}`,
  );
};
