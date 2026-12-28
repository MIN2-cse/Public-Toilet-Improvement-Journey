/* ============================================================
   Mail configuration
   ------------------------------------------------------------
   Only the PUBLIC key belongs in a browser file. It is designed to be
   visible: it can send mail through your templates and nothing else.
   The PRIVATE key (Account > Security) grants full API access to the
   account, so it must never be committed here or pasted into any page.
   If a private key has ever been shared, rotate it in the dashboard.

   Service ID and Template ID come from the dashboard:
     Email Services   -> the service ID   (service_xxxxxxx)
     Email Templates  -> the template ID  (template_xxxxxxx)
   ============================================================ */
window.EMAILJS_CONFIG = {
  publicKey: "vZTtOO2FYgiyRLZVK",
  serviceId: "",   // service_xxxxxxx  <- paste from Email Services
  templateId: "",  // template_xxxxxxx <- paste from Email Templates
  toEmail: "niranjanchatla08@gmail.com"
};
