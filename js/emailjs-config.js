/* ============================================================
   EmailJS configuration
   ------------------------------------------------------------
   1. Create a free account at https://www.emailjs.com
   2. Add an email service  -> copy the Service ID
   3. Create an email template -> copy the Template ID
      Suggested template variables (match the form field names):
        {{from_name}}   {{reply_to}}   {{role}}
        {{topic}}       {{message}}    {{page}}
   4. Account > General > Public Key -> copy it below
   5. Paste the three values and redeploy.

   Until these are filled in, the contact form still works:
   it validates the message and opens the visitor's mail app
   addressed to `toEmail`.
   ============================================================ */
window.EMAILJS_CONFIG = {
  publicKey: "",   // e.g. "AbCdEfGhIjKlMnOp"
  serviceId: "",   // e.g. "service_xxxxxxx"
  templateId: "",  // e.g. "template_xxxxxxx"
  toEmail: "niranjanchatla08@gmail.com"
};
