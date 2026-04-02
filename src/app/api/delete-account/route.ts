import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function POST(request: Request) {
  try {
    const { email, reason } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Configure Hostinger SMTP transporter
    const transporter = nodemailer.createTransport({
      host: "smtp.hostinger.com",
      port: 465,
      secure: true, // use SSL
      auth: {
        user: "delete@sportynix.com",
        pass: "Sportynix123@@",
      },
    });

    const mailOptions = {
      from: "delete@sportynix.com",
      to: "delete@sportynix.com",
      subject: `Account Deletion Request - ${email}`,
      text: `
        A new account deletion request has been received:

        Email: ${email}
        Reason: ${reason || "No reason provided"}

        Please process this deletion within 7 days as per company policy.
      `,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
          <h2 style="color: #ef4444; border-bottom: 2px solid #ef4444; padding-bottom: 10px;">Account Deletion Request (7-Day Action)</h2>
          <p style="font-size: 16px; color: #333;">A new request has been submitted from the Sportynix website. This account must be deleted within 7 days.</p>
          
          <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; padding-bottom: 10px;"><strong>User Email:</strong> ${email}</p>
            <p style="margin: 0;"><strong>Reason:</strong> ${reason || "<i>No reason provided</i>"}</p>
          </div>
          
          <p style="color: #666; font-size: 14px;">This request was sent from the /delete-account page.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ message: "Success" });
  } catch (error) {
    console.error("Email sending error:", error);
    return NextResponse.json(
      { error: "Failed to send email" },
      { status: 500 }
    );
  }
}
