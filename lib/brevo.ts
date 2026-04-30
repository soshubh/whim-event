type RegistrationEmailInput = {
  attendeeNumber: string;
  eventName: string;
  qrPngDataUrl: string;
  qrUrl: string;
  recipientEmail: string;
  recipientName?: string | null;
};

export async function sendRegistrationEmail(input: RegistrationEmailInput) {
  const apiKey = requireEnv("BREVO_API_KEY");
  const senderEmail = requireEnv("BREVO_FROM_EMAIL");
  const senderName = process.env.BREVO_FROM_NAME || "EventHook";
  const qrBase64 = input.qrPngDataUrl.replace(/^data:image\/png;base64,/, "");

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        email: senderEmail,
        name: senderName,
      },
      to: [
        {
          email: input.recipientEmail,
          name: input.recipientName || input.recipientEmail,
        },
      ],
      subject: `Your QR code for ${input.eventName}`,
      htmlContent: renderRegistrationEmail(input),
      attachment: [
        {
          name: `${input.attendeeNumber}-qr.png`,
          content: qrBase64,
        },
      ],
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Brevo email failed: ${response.status} ${details}`);
  }
}

function renderRegistrationEmail(input: RegistrationEmailInput) {
  return `
    <div style="font-family: Arial, sans-serif; color: #17202a; line-height: 1.5;">
      <h1 style="font-size: 22px; margin: 0 0 12px;">${escapeHtml(input.eventName)}</h1>
      <p style="margin: 0 0 16px;">Your registration is confirmed. Use this QR code at event entry.</p>
      <p style="margin: 0 0 8px;"><strong>Attendee number:</strong> ${escapeHtml(input.attendeeNumber)}</p>
      <p style="margin: 0 0 16px;"><a href="${escapeHtml(input.qrUrl)}">Open QR link</a></p>
      <img src="${input.qrPngDataUrl}" alt="Event QR code" width="220" height="220" />
    </div>
  `;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function requireEnv(key: string) {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }

  return value;
}
